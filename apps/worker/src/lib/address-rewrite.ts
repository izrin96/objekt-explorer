const IDENT_MAX = 63;

function quoteIdent(name: string) {
  return `"${name.replaceAll('"', '""')}"`;
}

function literal(value: string) {
  if (!/^0x[0-9a-f]{40}$/.test(value)) throw new Error(`not a lowercase address: ${value}`);
  return `'${value}'`;
}

export function eligibleEntriesSql(reserved: readonly string[], onlyUnapplied: boolean) {
  const list = reserved.map(literal).join(", ");
  return `SELECT m.abstract_address, m.base_address FROM address_map m
WHERE ${onlyUnapplied ? "m.applied_at IS NULL AND " : ""}m.abstract_address ~ '^0x[0-9a-f]{40}$'
  AND m.base_address ~ '^0x[0-9a-f]{40}$'
  AND m.abstract_address NOT IN (${list}) AND m.base_address NOT IN (${list})
  AND m.abstract_address <> m.base_address
  AND NOT EXISTS (SELECT 1 FROM address_map k WHERE k.abstract_address = m.base_address)`;
}

export function unappliedEntriesSql(reserved: readonly string[]) {
  return `SELECT e.abstract_address, e.base_address FROM (${eligibleEntriesSql(reserved, true)}) e
JOIN address_map c ON c.abstract_address = e.abstract_address
ORDER BY c.created_at, e.abstract_address`;
}

export function excludedEntriesSql(reserved: readonly string[], onlyUnapplied: boolean) {
  const list = reserved.map(literal).join(", ");
  return `SELECT
  count(*) FILTER (WHERE NOT (m.abstract_address ~ '^0x[0-9a-f]{40}$' AND m.base_address ~ '^0x[0-9a-f]{40}$'))::int AS malformed,
  count(*) FILTER (WHERE m.abstract_address IN (${list}) OR m.base_address IN (${list}))::int AS reserved,
  count(*) FILTER (WHERE m.abstract_address = m.base_address)::int AS same,
  count(*) FILTER (WHERE EXISTS (SELECT 1 FROM address_map k WHERE k.abstract_address = m.base_address))::int AS chained
FROM address_map m${onlyUnapplied ? " WHERE m.applied_at IS NULL" : ""}`;
}

export function batchRewriteSql(table: string, key: string, keyType: string, columns: string[]) {
  if (columns.length === 0) throw new Error("no columns to rewrite");
  const t = quoteIdent(table);
  const k = quoteIdent(key);
  const sets = columns
    .map(quoteIdent)
    .map(
      (c) =>
        `${c} = COALESCE((SELECT m.base_address FROM map_run m WHERE m.abstract_address = t.${c}), t.${c})`,
    )
    .join(",\n      ");
  const any = columns
    .map(quoteIdent)
    // EXISTS, never IN: under an OR, IN scans the whole map for every row once it outgrows work_mem
    .map((c) => `EXISTS (SELECT 1 FROM map_run m WHERE m.abstract_address = t.${c})`)
    .join(" OR ");
  return `WITH batch AS (
  SELECT ${k} FROM ${t} WHERE $1::text IS NULL OR ${k} > $1::${keyType} ORDER BY ${k} LIMIT $2
), changed AS (
  UPDATE ${t} t SET ${sets}
  WHERE t.${k} IN (SELECT ${k} FROM batch) AND (${any})
  RETURNING 1
)
SELECT (SELECT ${k}::text FROM batch ORDER BY ${k} DESC LIMIT 1) AS last,
  (SELECT count(*) FROM batch)::int AS scanned,
  (SELECT count(*) FROM changed)::int AS changed`;
}

export const TARGETED_SQL = [
  `UPDATE transfer SET "from" = $2 WHERE "from" = $1`,
  `UPDATE transfer SET "to" = $2 WHERE "to" = $1`,
  `UPDATE objekt SET owner = $2 WHERE owner = $1`,
  `UPDATE vote SET "from" = $2 WHERE "from" = $1`,
] as const;

export const STAMP_ONE_SQL = `UPDATE address_map SET applied_at = now() WHERE abstract_address = $1 AND base_address = $2 AND applied_at IS NULL`;

export type IndexInfo = { name: string; def: string };
export type ConstraintInfo = { name: string; type: string; def: string };

export type SwapInput = {
  table: string;
  columns: string[];
  indexes: IndexInfo[];
  constraints: ConstraintInfo[];
  /** the copy's not-null constraints after `CREATE TABLE … (LIKE …)` (PostgreSQL 18 names them) */
  copyNotNull: ConstraintInfo[];
  grants: { grantee: string; privilege: string }[];
  reloptions: string[];
};

export type SwapPlan = {
  newTable: string;
  oldTable: string;
  create: string;
  copy: string;
  build: string[];
  swap: string[];
};

const SWAPPED_TYPES = new Set(["p", "u", "f", "c", "x"]);

export function planTableSwap(input: SwapInput, addressColumns: [string, string]): SwapPlan {
  const { table } = input;
  const newTable = checkedName(`${table}_new`);
  const oldTable = checkedName(`${table}_old`);
  for (const column of addressColumns) {
    if (!input.columns.includes(column)) throw new Error(`${table} has no column ${column}`);
  }
  const unknown = input.constraints.filter((c) => c.type !== "n" && !SWAPPED_TYPES.has(c.type));
  if (unknown.length > 0) {
    throw new Error(`unsupported constraint types: ${unknown.map((c) => c.name).join(", ")}`);
  }
  const swapped = input.constraints.filter((c) => SWAPPED_TYPES.has(c.type));

  const [fromColumn, toColumn] = addressColumns;
  const select = input.columns.map((column) => {
    const c = quoteIdent(column);
    if (column === fromColumn) return `COALESCE(mf.base_address, t.${c})`;
    if (column === toColumn) return `COALESCE(mt.base_address, t.${c})`;
    return `t.${c}`;
  });
  const copy = `INSERT INTO ${quoteIdent(newTable)} (${input.columns.map(quoteIdent).join(", ")})
SELECT ${select.join(", ")}
FROM ${quoteIdent(table)} t
LEFT JOIN map_run mf ON mf.abstract_address = t.${quoteIdent(fromColumn)}
LEFT JOIN map_run mt ON mt.abstract_address = t.${quoteIdent(toColumn)}`;

  const build = [
    ...input.indexes.map((index) =>
      retargetIndex(index.def, table, newTable, checkedName(`${index.name}_new`)),
    ),
    ...swapped.map(
      (c) =>
        `ALTER TABLE ${quoteIdent(newTable)} ADD CONSTRAINT ${quoteIdent(checkedName(`${c.name}_new`))} ${c.def}`,
    ),
    ...input.grants.map(
      (g) =>
        `GRANT ${privilege(g.privilege)} ON ${quoteIdent(newTable)} TO ${g.grantee === "PUBLIC" ? "PUBLIC" : quoteIdent(g.grantee)}`,
    ),
    ...(input.reloptions.length > 0
      ? [`ALTER TABLE ${quoteIdent(newTable)} SET (${input.reloptions.map(reloption).join(", ")})`]
      : []),
  ];

  const swap = [
    ...input.indexes.map(
      (i) =>
        `ALTER INDEX ${quoteIdent(i.name)} RENAME TO ${quoteIdent(checkedName(`${i.name}_old`))}`,
    ),
    ...swapped.map(
      (c) =>
        `ALTER TABLE ${quoteIdent(table)} RENAME CONSTRAINT ${quoteIdent(c.name)} TO ${quoteIdent(checkedName(`${c.name}_old`))}`,
    ),
    `ALTER TABLE ${quoteIdent(table)} RENAME TO ${quoteIdent(oldTable)}`,
    `ALTER TABLE ${quoteIdent(newTable)} RENAME TO ${quoteIdent(table)}`,
    ...input.indexes.map(
      (i) => `ALTER INDEX ${quoteIdent(`${i.name}_new`)} RENAME TO ${quoteIdent(i.name)}`,
    ),
    ...swapped.map(
      (c) =>
        `ALTER TABLE ${quoteIdent(table)} RENAME CONSTRAINT ${quoteIdent(`${c.name}_new`)} TO ${quoteIdent(c.name)}`,
    ),
    ...notNullRenames(input, table),
  ];

  return {
    newTable,
    oldTable,
    create: createCopySql(table),
    copy,
    build,
    swap,
  };
}

export function createCopySql(table: string) {
  return `CREATE TABLE ${quoteIdent(checkedName(`${table}_new`))} (LIKE ${quoteIdent(table)} INCLUDING DEFAULTS INCLUDING STORAGE INCLUDING COMPRESSION)`;
}

function notNullRenames(input: SwapInput, table: string) {
  const renames: string[] = [];
  for (const original of input.constraints.filter((c) => c.type === "n")) {
    const copy = input.copyNotNull.find((c) => c.def === original.def);
    if (!copy) throw new Error(`the copy lacks ${original.def}`);
    if (copy.name !== original.name) {
      renames.push(
        `ALTER TABLE ${quoteIdent(table)} RENAME CONSTRAINT ${quoteIdent(copy.name)} TO ${quoteIdent(original.name)}`,
      );
    }
  }
  return renames;
}

function checkedName(name: string) {
  if (Buffer.byteLength(name) > IDENT_MAX) throw new Error(`name too long: ${name}`);
  return name;
}

const IDENT = String.raw`(?:"(?:[^"]|"")+"|[^\s."]+)`;

export function retargetIndex(def: string, table: string, newTable: string, newName: string) {
  const pattern = new RegExp(
    String.raw`^CREATE (UNIQUE )?INDEX ${IDENT} ON (?:ONLY )?(?:${IDENT}\.)?(?:${table}|"${table}") USING `,
  );
  const match = pattern.exec(def);
  if (!match) throw new Error(`unexpected index definition: ${def}`);
  return `CREATE ${match[1] ?? ""}INDEX ${quoteIdent(newName)} ON ${quoteIdent(newTable)} USING ${def.slice(match[0].length)}`;
}

function privilege(value: string) {
  if (!/^[A-Z ]+$/.test(value)) throw new Error(`unexpected privilege: ${value}`);
  return value;
}

function reloption(value: string) {
  if (!/^[a-z_.]+=[\w.]+$/.test(value)) throw new Error(`unexpected reloption: ${value}`);
  return value;
}

export function gb(bytes: number) {
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}
