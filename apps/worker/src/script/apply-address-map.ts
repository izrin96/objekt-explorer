/**
 * Rewrites every stored Abstract address that has an `address_map` entry to its Base address
 * (openspec `base-chain-migration`, design Decisions 7 and 8). Run it only with the indexer and
 * the worker stopped. Never rewritten: the spin and null addresses, an entry whose Base address is
 * itself a key (a chain; listed for the owner), and any address without an entry.
 *
 * --indexer --bulk      the first run. `objekt.owner` and `vote."from"` are updated in place in
 *                       keyset batches (`--batch`, default 50,000) and vacuumed; then `transfer` is
 *                       copied to `transfer_new` with both addresses mapped, every index and
 *                       constraint of `transfer` is built on it under a `_new` name, and in one
 *                       transaction the names swap: `transfer` is the copy, with production's
 *                       exact names, and the original stays as `transfer_old` with `_old` on each
 *                       name, for the owner to drop after checking counts:
 *                         DROP TABLE transfer_old;
 *                       The copy runs in one transaction that holds `transfer` in SHARE mode
 *                       (reads go on, writes wait), so a failure leaves `transfer` as it was. It
 *                       needs free disk for a second `transfer` plus WAL; the dry run prints it.
 *   --transfer-in-place  with --bulk, when that disk is not there: `transfer` is updated in place
 *                       in keyset batches instead, with a VACUUM every `--vacuum-every` batches
 *                       (default 20). On a large table, stop the web too and drop every secondary
 *                       index of `objekt` and `transfer` for the run (`apps/worker/AGENTS.md`,
 *                       Chain move): with them a batch crawls, and the web's reads of an unindexed
 *                       table fill the disk with temp files.
 * --indexer --targeted  late entries: per unapplied entry, one transaction of indexed updates.
 * Both stamp `applied_at` on the entries they applied, and read only unapplied ones, so a second
 * run finds nothing to do.
 *
 * --app                 one app-database transaction (design Decision 8): `user_address` (a split
 *                       profile is merged into the old row), `lists.profile_address`,
 *                       `pins.address`, `locked_objekts.address` (the same token under both
 *                       addresses keeps the old-address row), `address_link_event.address`,
 *                       `trade_leg` addresses on legs not yet verified, and `cosmo_session`
 *                       (opened with the old address and sealed again for the new one under
 *                       `COSMO_SESSION_KEY`; one that does not open is marked dead). It reads every
 *                       eligible entry, applied or not, since its own writes leave nothing to
 *                       redo: a second run plans no change. Entries it skips (two profiles linked
 *                       to different accounts, two Abstract addresses on one Base address) are left
 *                       untouched in every app table and listed.
 *
 * A dry run by default, with plain reads only, and it refuses to start unless the connection is
 * read-only; it prints the rows each table would change and, for the indexer, the table sizes.
 * `--apply` writes.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/apply-address-map.ts --indexer --bulk
 *   bun run --env-file=../../.env src/script/apply-address-map.ts --indexer --bulk --apply
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/apply-address-map.ts --app
 *   bun run --env-file=../../.env src/script/apply-address-map.ts --app --apply
 *
 * `--maintenance-work-mem` (default 1GB) sizes the index builds of the copy; `--report <file>`
 * writes the app run's skipped entries and conflicts as TSV (under `tmp/`, deleted after).
 */
import { parseArgs } from "node:util";

import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { Addresses } from "@repo/lib";
import { open, seal, sessionAad } from "@repo/lib/server/sealed";

import {
  STAMP_ONE_SQL,
  TARGETED_SQL,
  type ConstraintInfo,
  type IndexInfo,
  batchRewriteSql,
  createCopySql,
  eligibleEntriesSql,
  excludedEntriesSql,
  gb,
  planTableSwap,
} from "@/lib/address-rewrite";
import {
  type ListRow,
  type Profile,
  type TokenRow,
  planLists,
  planProfiles,
  planTokenRows,
  rewriteAddresses,
  sessionAction,
} from "@/lib/address-rewrite-app";

const { values: args } = parseArgs({
  options: {
    indexer: { type: "boolean", default: false },
    app: { type: "boolean", default: false },
    bulk: { type: "boolean", default: false },
    targeted: { type: "boolean", default: false },
    "transfer-in-place": { type: "boolean", default: false },
    apply: { type: "boolean", default: false },
    batch: { type: "string", default: "50000" },
    "vacuum-every": { type: "string", default: "20" },
    "maintenance-work-mem": { type: "string", default: "1GB" },
    report: { type: "string" },
  },
  strict: true,
});

const TAG = "[apply-address-map]";
const RESERVED = [Addresses.SPIN, Addresses.NULL];
const SAMPLE = 20;

function fail(message: string): never {
  console.error(`${TAG} refused: ${message}`);
  process.exit(1);
}

if (args.indexer === args.app) fail("pass exactly one of --indexer or --app");
if (args.indexer && args.bulk === args.targeted)
  fail("--indexer needs exactly one of --bulk or --targeted");
if (args["transfer-in-place"] && !args.bulk) fail("--transfer-in-place goes with --bulk");
const APPLY = args.apply;
const BATCH = Number(args.batch);
const VACUUM_EVERY = Number(args["vacuum-every"]);
if (!Number.isInteger(BATCH) || BATCH < 1) fail("--batch must be a positive integer");
if (!Number.isInteger(VACUUM_EVERY) || VACUUM_EVERY < 1)
  fail("--vacuum-every must be a positive integer");
if (!/^\d+(kB|MB|GB)$/.test(args["maintenance-work-mem"]))
  fail("--maintenance-work-mem looks like 1GB");

const indexerClient = await indexer.$client.connect();
type Client = typeof indexerClient;

async function readOnly(client: Client) {
  const { rows } = await client.query<{ transaction_read_only: string }>(
    "show transaction_read_only",
  );
  return rows[0]?.transaction_read_only === "on";
}

async function checkMode(client: Client) {
  const ro = await readOnly(client);
  if (!APPLY && !ro) {
    fail(
      "a dry run needs a read-only connection: pass PGOPTIONS='-c default_transaction_read_only=on'",
    );
  }
  if (APPLY && ro) fail("--apply needs a writable connection");
  // the counts scan whole tables and the copy runs for hours
  await client.query("SET statement_timeout = 0");
}

async function one<T extends Record<string, unknown>>(
  client: Client,
  text: string,
  values: unknown[] = [],
) {
  const { rows } = await client.query<T>(text, values);
  return rows[0]!;
}

const sample = <T>(items: readonly T[], show: (item: T) => string) =>
  items.length === 0
    ? ""
    : `\n    ${items.slice(0, SAMPLE).map(show).join("\n    ")}${items.length > SAMPLE ? "\n    …" : ""}`;

async function entryCounts(onlyUnapplied: boolean) {
  const totals = await one<{ total: number; unapplied: number }>(
    indexerClient,
    "SELECT count(*)::int AS total, count(*) FILTER (WHERE applied_at IS NULL)::int AS unapplied FROM address_map",
  );
  const eligible = await one<{ n: number }>(
    indexerClient,
    `SELECT count(*)::int AS n FROM (${eligibleEntriesSql(RESERVED, onlyUnapplied)}) e`,
  );
  const excluded = await one<{
    malformed: number;
    reserved: number;
    same: number;
    chained: number;
  }>(indexerClient, excludedEntriesSql(RESERVED, onlyUnapplied));
  console.log(`
address_map
  entries                                  ${totals.total} (unapplied ${totals.unapplied})
  ${onlyUnapplied ? "unapplied entries this run applies" : "entries this run reads          "}       ${eligible.n}
  left out: malformed ${excluded.malformed}, spin/null ${excluded.reserved}, same address ${excluded.same}, chained ${excluded.chained}`);
  if (excluded.chained > 0) {
    const { rows } = await indexerClient.query<{ abstract_address: string; base_address: string }>(
      `SELECT m.abstract_address, m.base_address FROM address_map m
       WHERE EXISTS (SELECT 1 FROM address_map k WHERE k.abstract_address = m.base_address) LIMIT ${SAMPLE}`,
    );
    console.log(
      `  chained entries:${sample(rows, (r) => `${r.abstract_address} → ${r.base_address}`)}`,
    );
  }
  return eligible.n;
}

// ---------------------------------------------------------------- indexer

async function indexerRowCounts() {
  const m = eligibleEntriesSql(RESERVED, true);
  const transfer = await one<{ from: string; to: string; rows: string; total: string }>(
    indexerClient,
    `WITH m AS MATERIALIZED (${m})
     SELECT count(mf.abstract_address)::text AS "from", count(mt.abstract_address)::text AS "to",
       count(*) FILTER (WHERE mf.abstract_address IS NOT NULL OR mt.abstract_address IS NOT NULL)::text AS rows,
       count(*)::text AS total
     FROM transfer t
     LEFT JOIN m mf ON mf.abstract_address = t."from"
     LEFT JOIN m mt ON mt.abstract_address = t."to"`,
  );
  const single = async (table: string, column: string) =>
    one<{ n: string; total: string }>(
      indexerClient,
      `WITH m AS MATERIALIZED (${m})
       SELECT count(m.abstract_address)::text AS n, count(*)::text AS total
       FROM ${table} t LEFT JOIN m ON m.abstract_address = t.${column}`,
    );
  const objekt = await single("objekt", "owner");
  const vote = await single("vote", `"from"`);
  const outbox = await one<{ n: string }>(
    indexerClient,
    `WITH m AS MATERIALIZED (${m}) SELECT count(*)::text AS n FROM list_event_outbox t
     LEFT JOIN m mf ON mf.abstract_address = t.from_address
     LEFT JOIN m mt ON mt.abstract_address = t.to_address
     WHERE mf.abstract_address IS NOT NULL OR mt.abstract_address IS NOT NULL`,
  );
  const pending = await one<{ n: string }>(
    indexerClient,
    `WITH m AS MATERIALIZED (${m}) SELECT count(*)::text AS n FROM pending_transfer t
     LEFT JOIN m mf ON mf.abstract_address = t."from"
     LEFT JOIN m mt ON mt.abstract_address = t."to"
     WHERE mf.abstract_address IS NOT NULL OR mt.abstract_address IS NOT NULL`,
  );
  console.log(`
Rows that would change (unapplied entries)
  transfer   ${transfer.rows} of ${transfer.total} (from ${transfer.from}, to ${transfer.to})
  objekt     ${objekt.n} of ${objekt.total} (owner)
  vote       ${vote.n} of ${vote.total} (from)
  not rewritten, for the owner to look at: list_event_outbox ${outbox.n}, pending_transfer ${pending.n}`);
  return { transferRows: Number(transfer.rows), transferTotal: Number(transfer.total) };
}

async function sizes(transferShare: number) {
  const { rows } = await indexerClient.query<{
    name: string;
    heap: string;
    indexes: string;
    total: string;
  }>(
    `SELECT c AS name, pg_relation_size(c::regclass)::text AS heap,
       pg_indexes_size(c::regclass)::text AS indexes, pg_total_relation_size(c::regclass)::text AS total
     FROM unnest(ARRAY['transfer', 'objekt', 'vote']) c`,
  );
  const wal = await one<{ max_wal_size: string }>(indexerClient, "show max_wal_size");
  const db = await one<{ size: string }>(
    indexerClient,
    "SELECT pg_database_size(current_database())::text AS size",
  );
  const total = (name: string) => Number(rows.find((r) => r.name === name)?.total ?? 0);
  console.log(`
Sizes (table + indexes)
${rows.map((r) => `  ${r.name.padEnd(10)} ${gb(Number(r.heap))} + ${gb(Number(r.indexes))} = ${gb(Number(r.total))}`).join("\n")}
  database   ${gb(Number(db.size))}; max_wal_size ${wal.max_wal_size}
Free disk needed (check with df on the database volume)
  --bulk                    at least ${gb(total("transfer") + total("objekt") + total("vote"))}: a full copy of transfer, plus new row versions of objekt and vote at worst, plus WAL
  --bulk --transfer-in-place about ${gb(total("transfer") * Math.max(transferShare, 0.05) + total("objekt") + total("vote"))} between vacuums, plus WAL`);
}

async function preflight() {
  const problems: string[] = [];
  const exists = await one<{ new: string | null; old: string | null }>(
    indexerClient,
    "SELECT to_regclass('transfer_new')::text AS new, to_regclass('transfer_old')::text AS old",
  );
  if (exists.new) problems.push("transfer_new exists (a failed run? drop it after checking)");
  if (exists.old) problems.push("transfer_old exists (drop the previous copy first)");
  const inbound = await indexerClient.query<{ name: string }>(
    `SELECT conname || ' on ' || conrelid::regclass::text AS name FROM pg_constraint
     WHERE confrelid = 'transfer'::regclass AND conrelid <> 'transfer'::regclass`,
  );
  for (const row of inbound.rows) problems.push(`foreign key into transfer: ${row.name}`);
  const views = await indexerClient.query<{ name: string }>(
    `SELECT DISTINCT c.oid::regclass::text AS name FROM pg_depend d
     JOIN pg_rewrite r ON r.oid = d.objid JOIN pg_class c ON c.oid = r.ev_class
     WHERE d.refobjid = 'transfer'::regclass AND c.oid <> 'transfer'::regclass`,
  );
  for (const row of views.rows) problems.push(`view or rule reads transfer: ${row.name}`);
  const triggers = await indexerClient.query<{ tgname: string }>(
    "SELECT tgname FROM pg_trigger WHERE tgrelid = 'transfer'::regclass AND NOT tgisinternal",
  );
  for (const row of triggers.rows) problems.push(`trigger on transfer: ${row.tgname}`);
  const owner = await one<{ owner: string; me: string }>(
    indexerClient,
    "SELECT pg_get_userbyid(relowner) AS owner, current_user AS me FROM pg_class WHERE oid = 'transfer'::regclass",
  );
  if (owner.owner !== owner.me)
    problems.push(`transfer is owned by ${owner.owner}, this connection is ${owner.me}`);
  return problems;
}

async function readSwapInput(table: string) {
  const columns = await indexerClient.query<{ attname: string }>(
    `SELECT attname FROM pg_attribute WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped ORDER BY attnum`,
    [table],
  );
  const indexes = await indexerClient.query<IndexInfo>(
    `SELECT i.relname AS name, pg_get_indexdef(i.oid) AS def
     FROM pg_index x JOIN pg_class i ON i.oid = x.indexrelid
     WHERE x.indrelid = $1::regclass
       AND NOT EXISTS (SELECT 1 FROM pg_constraint c WHERE c.conindid = x.indexrelid AND c.conrelid = x.indrelid)
     ORDER BY i.relname`,
    [table],
  );
  const constraints = await readConstraints(table);
  const grants = await indexerClient.query<{ grantee: string; privilege: string }>(
    `SELECT CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END AS grantee,
       a.privilege_type AS privilege
     FROM pg_class c, aclexplode(c.relacl) a WHERE c.oid = $1::regclass AND a.grantee <> c.relowner`,
    [table],
  );
  const options = await one<{ reloptions: string[] }>(
    indexerClient,
    "SELECT coalesce(reloptions, '{}') AS reloptions FROM pg_class WHERE oid = $1::regclass",
    [table],
  );
  return {
    columns: columns.rows.map((r) => r.attname),
    indexes: indexes.rows,
    constraints,
    grants: grants.rows,
    reloptions: options.reloptions,
  };
}

async function readConstraints(table: string) {
  const { rows } = await indexerClient.query<ConstraintInfo>(
    `SELECT conname AS name, contype::text AS type, pg_get_constraintdef(oid) AS def
     FROM pg_constraint WHERE conrelid = $1::regclass ORDER BY conname`,
    [table],
  );
  return rows;
}

async function createMapRun() {
  await indexerClient.query("DROP TABLE IF EXISTS map_run");
  await indexerClient.query(`CREATE TEMP TABLE map_run AS ${eligibleEntriesSql(RESERVED, true)}`);
  await indexerClient.query("ALTER TABLE map_run ADD PRIMARY KEY (abstract_address)");
  await indexerClient.query("ANALYZE map_run");
  return (await one<{ n: number }>(indexerClient, "SELECT count(*)::int AS n FROM map_run")).n;
}

async function rewriteInBatches(
  table: string,
  key: string,
  keyType: string,
  columns: string[],
  vacuumEvery?: number,
) {
  const text = batchRewriteSql(table, key, keyType, columns);
  let last: string | null = null;
  let scanned = 0;
  let changed = 0;
  let batches = 0;
  const started = Date.now();
  while (true) {
    const row: { last: string | null; scanned: number; changed: number } = await one(
      indexerClient,
      text,
      [last, BATCH],
    );
    if (row.scanned === 0) break;
    last = row.last;
    scanned += row.scanned;
    changed += row.changed;
    batches += 1;
    if (vacuumEvery && batches % vacuumEvery === 0) await indexerClient.query(`VACUUM ${table}`);
    if (batches % 50 === 0) {
      const minutes = ((Date.now() - started) / 60_000).toFixed(1);
      console.log(`${TAG} ${table}: ${scanned} scanned, ${changed} changed, ${minutes} min`);
    }
  }
  console.log(`${TAG} ${table}: ${scanned} scanned, ${changed} changed`);
  await indexerClient.query(`VACUUM (ANALYZE) ${table}`);
  return changed;
}

async function swapTransfer() {
  const input = await readSwapInput("transfer");
  console.log(
    `${TAG} transfer: ${input.columns.length} columns, ${input.indexes.length} indexes, ` +
      `${input.constraints.length} constraints, ${input.grants.length} grants`,
  );
  await indexerClient.query("BEGIN");
  try {
    await indexerClient.query(`SET LOCAL maintenance_work_mem = '${args["maintenance-work-mem"]}'`);
    await indexerClient.query("SET LOCAL lock_timeout = '30s'");
    await indexerClient.query("LOCK TABLE transfer IN SHARE MODE");
    await indexerClient.query(createCopySql("transfer"));
    const copyNotNull = (await readConstraints("transfer_new")).filter((c) => c.type === "n");
    const plan = planTableSwap({ table: "transfer", ...input, copyNotNull }, ["from", "to"]);
    let started = Date.now();
    const copied = await indexerClient.query(plan.copy);
    console.log(
      `${TAG} copied ${copied.rowCount} rows in ${((Date.now() - started) / 60_000).toFixed(1)} min`,
    );
    for (const statement of plan.build) {
      started = Date.now();
      await indexerClient.query(statement);
      console.log(
        `${TAG} ${((Date.now() - started) / 60_000).toFixed(1)} min: ${statement.slice(0, 120)}`,
      );
    }
    await indexerClient.query(`ANALYZE ${plan.newTable}`);
    const counts = await one<{ old: string; new: string; left: string }>(
      indexerClient,
      `SELECT (SELECT count(*) FROM transfer)::text AS old, (SELECT count(*) FROM transfer_new)::text AS new,
         (SELECT count(*) FROM transfer_new t
            LEFT JOIN map_run mf ON mf.abstract_address = t."from"
            LEFT JOIN map_run mt ON mt.abstract_address = t."to"
            WHERE mf.abstract_address IS NOT NULL OR mt.abstract_address IS NOT NULL)::text AS left`,
    );
    if (counts.old !== counts.new)
      throw new Error(`row counts differ: transfer ${counts.old}, copy ${counts.new}`);
    if (counts.left !== "0")
      throw new Error(`${counts.left} rows of the copy still hold a mapped address`);
    await indexerClient.query("LOCK TABLE transfer IN ACCESS EXCLUSIVE MODE");
    for (const statement of plan.swap) await indexerClient.query(statement);
    const stamped = await stampRun();
    await indexerClient.query("COMMIT");
    console.log(
      `${TAG} swapped: transfer holds ${counts.new} rows; the original is transfer_old; stamped ${stamped} entries`,
    );
  } catch (error) {
    await indexerClient.query("ROLLBACK");
    throw error;
  }
}

async function stampRun() {
  const { rowCount } = await indexerClient.query(
    `UPDATE address_map SET applied_at = now()
     WHERE abstract_address IN (SELECT abstract_address FROM map_run) AND applied_at IS NULL`,
  );
  return rowCount ?? 0;
}

async function runIndexer() {
  await checkMode(indexerClient);
  console.log(`${TAG} indexer, ${args.bulk ? "bulk" : "targeted"}, ${APPLY ? "APPLY" : "dry run"}`);
  const eligible = await entryCounts(true);
  if (!APPLY) {
    const { transferRows, transferTotal } = await indexerRowCounts();
    await sizes(transferTotal > 0 ? transferRows / transferTotal : 0);
    if (args.bulk && !args["transfer-in-place"]) {
      const problems = await preflight();
      console.log(`\nBulk copy preflight: ${problems.length === 0 ? "ok" : problems.join("; ")}`);
    }
    console.log("\ndry run: nothing written");
    return;
  }
  if (eligible === 0) {
    console.log(`${TAG} no unapplied entries: nothing to do`);
    return;
  }

  if (args.targeted) {
    const { rows } = await indexerClient.query<{ abstract_address: string; base_address: string }>(
      eligibleEntriesSql(RESERVED, true),
    );
    const changed = [0, 0, 0, 0];
    for (const [i, entry] of rows.entries()) {
      const values = [entry.abstract_address, entry.base_address];
      await indexerClient.query("BEGIN");
      try {
        for (const [j, statement] of TARGETED_SQL.entries()) {
          changed[j]! += (await indexerClient.query(statement, values)).rowCount ?? 0;
        }
        await indexerClient.query(STAMP_ONE_SQL, values);
        await indexerClient.query("COMMIT");
      } catch (error) {
        await indexerClient.query("ROLLBACK");
        throw error;
      }
      if ((i + 1) % 1000 === 0) console.log(`${TAG} ${i + 1}/${rows.length} entries`);
    }
    console.log(
      `${TAG} applied ${rows.length} entries: transfer from ${changed[0]}, to ${changed[1]}, objekt ${changed[2]}, vote ${changed[3]}`,
    );
    return;
  }

  if (!args["transfer-in-place"]) {
    const problems = await preflight();
    if (problems.length > 0) fail(problems.join("; "));
  }
  const runSize = await createMapRun();
  console.log(`${TAG} map_run holds ${runSize} entries`);
  await rewriteInBatches("objekt", "id", "varchar", ["owner"]);
  await rewriteInBatches("vote", "id", "uuid", ["from"]);
  if (args["transfer-in-place"]) {
    await rewriteInBatches("transfer", "id", "uuid", ["from", "to"], VACUUM_EVERY);
    console.log(`${TAG} stamped ${await stampRun()} entries`);
  } else {
    await swapTransfer();
  }
  const left = await one<{ objekt: string; vote: string }>(
    indexerClient,
    `SELECT (SELECT count(*) FROM objekt WHERE owner IN (SELECT abstract_address FROM map_run))::text AS objekt,
       (SELECT count(*) FROM vote WHERE "from" IN (SELECT abstract_address FROM map_run))::text AS vote`,
  );
  console.log(`${TAG} mapped addresses left: objekt ${left.objekt}, vote ${left.vote}`);
}

// ---------------------------------------------------------------- app

const CHUNK = 20_000;

function chunks<T>(items: readonly T[], size = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function byAddress<T extends Record<string, unknown>>(
  client: Client,
  text: (param: string) => string,
  addresses: readonly string[],
) {
  const rows: T[] = [];
  for (const slice of chunks(addresses)) {
    rows.push(...(await client.query<T>(text("$1::citext[]"), [slice])).rows);
  }
  return rows;
}

async function runApp() {
  const appClient = await db.$client.connect();
  await checkMode(appClient);
  console.log(`${TAG} app, ${APPLY ? "APPLY" : "dry run"}`);
  await entryCounts(false);
  const { rows: entryRows } = await indexerClient.query<{
    abstract_address: string;
    base_address: string;
  }>(eligibleEntriesSql(RESERVED, false));
  const map = new Map(entryRows.map((r) => [r.abstract_address, r.base_address]));
  const key = process.env.COSMO_SESSION_KEY;

  if (APPLY) {
    await appClient.query("BEGIN");
    await appClient.query("SET LOCAL lock_timeout = '10s'");
    await appClient.query(
      "LOCK TABLE user_address, lists, pins, locked_objekts, address_link_event, trade_leg, cosmo_session IN SHARE ROW EXCLUSIVE MODE",
    );
  }
  try {
    const everyAddress = [...new Set([...map.keys(), ...map.values()])];
    const profiles = await byAddress<Profile>(
      appClient,
      (
        p,
      ) => `SELECT id, lower(address::text) AS address, nickname::text AS nickname, user_id AS "userId",
          linked_at::text AS "linkedAt", is_default AS "isDefault", banner_img_url AS "bannerImgUrl",
          banner_img_type AS "bannerImgType", banner_updated_at::text AS "bannerUpdatedAt", bio,
          grid_columns AS "gridColumns", cosmo_id AS "cosmoId", last_cosmo_check::text AS "lastCosmoCheck"
        FROM user_address WHERE address = ANY(${p})`,
      everyAddress,
    );
    const plan = planProfiles(map, profiles);
    const applied = plan.applied;
    const appliedAddresses = [...new Set([...applied.keys(), ...applied.values()])];
    const pins = planTokenRows(
      applied,
      await byAddress<TokenRow>(
        appClient,
        (p) =>
          `SELECT id, lower(address::text) AS address, token_id AS "tokenId" FROM pins WHERE address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const locks = planTokenRows(
      applied,
      await byAddress<TokenRow>(
        appClient,
        (p) =>
          `SELECT id, lower(address::text) AS address, token_id AS "tokenId" FROM locked_objekts WHERE address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const lists = planLists(
      applied,
      await byAddress<ListRow>(
        appClient,
        (p) =>
          `SELECT id, lower(profile_address::text) AS "profileAddress", profile_slug AS "profileSlug" FROM lists WHERE profile_address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const linkEvents = (
      await byAddress<{ n: number }>(
        appClient,
        (p) => `SELECT count(*)::int AS n FROM address_link_event WHERE address = ANY(${p})`,
        [...applied.keys()],
      )
    ).reduce((sum, row) => sum + row.n, 0);
    const { rows: legRows } = await appClient.query<{ id: number; from: string[]; to: string[] }>(
      `SELECT id, from_addresses AS "from", to_addresses AS "to" FROM trade_leg
       WHERE transfer_id IS NULL AND verified_at IS NULL`,
    );
    const legs = legRows.flatMap((leg) => {
      const from = rewriteAddresses(applied, leg.from);
      const to = rewriteAddresses(applied, leg.to);
      return from || to ? [{ leg, from: from ?? leg.from, to: to ?? leg.to }] : [];
    });

    const { rows: sessionRows } = await appClient.query<{
      id: number;
      userId: string;
      address: string;
      sealed: string | null;
    }>(
      `SELECT id, user_id AS "userId", lower(cosmo_address::text) AS address, cookie_sealed AS sealed FROM cosmo_session`,
    );
    const sessionAt = new Set(sessionRows.map((s) => s.address));
    const live = sessionRows.filter((s) => s.sealed !== null);
    const opens = (s: { sealed: string | null; userId: string }, address: string) => {
      if (!key || s.sealed === null) return null;
      try {
        return open(s.sealed, key, sessionAad(s.userId, address));
      } catch {
        return null;
      }
    };
    const mappedSessions = sessionRows.filter((s) => applied.has(s.address));
    const mappedLive = mappedSessions.filter((s) => s.sealed !== null);
    if (mappedLive.length > 0) {
      if (!key) {
        if (APPLY)
          fail(`${mappedLive.length} live mapped sessions and COSMO_SESSION_KEY is not set`);
        console.log(
          `\n${TAG} COSMO_SESSION_KEY is not set: the ${mappedLive.length} live mapped sessions are not checked`,
        );
      } else if (!live.some((s) => opens(s, s.address) !== null)) {
        fail("COSMO_SESSION_KEY opens no live session: the wrong key would mark every one dead");
      }
    }
    const sessions = mappedSessions.map((s) => {
      const base = applied.get(s.address)!;
      const plaintext = opens(s, s.address);
      return {
        session: s,
        base,
        plaintext,
        action: sessionAction({
          sealed: s.sealed !== null,
          opened: plaintext !== null,
          targetTaken: sessionAt.has(base),
        }),
      };
    });
    const count = (action: string) => sessions.filter((s) => s.action === action).length;

    console.log(`
Entries
  read                                     ${map.size}
  applied in the app                       ${applied.size}
  skipped, two profiles linked to different accounts  ${plan.skipped.filter((s) => s.reason === "both-linked").length}${sample(
    plan.skipped.filter((s) => s.reason === "both-linked"),
    (s) => `${s.abstract} (${s.abstractUser}) → ${s.base} (${s.baseUser})`,
  )}
  skipped, Base address shared by two      ${plan.skipped.filter((s) => s.reason === "shared-target").length}${sample(
    plan.skipped.filter((s) => s.reason === "shared-target"),
    (s) => `${s.abstract} → ${s.base}`,
  )}

Rows that would change
  user_address    moved ${plan.moves.length}, merged ${plan.merges.length} (the Base-address row deleted, its nickname, Cosmo id and check kept)
  pins            moved ${pins.moves.length}, new-address twins deleted ${pins.deletes.length}
  locked_objekts  moved ${locks.moves.length}, new-address twins deleted ${locks.deletes.length}
  lists           moved ${lists.moves.length}, kept for a profile slug clash ${lists.conflicts.length}${sample(lists.conflicts, (c) => `list ${c.id} at ${c.address} (${c.slug})`)}
  address_link_event  ${linkEvents}
  trade_leg       ${legs.length} legs not yet verified
  cosmo_session   resealed ${count("reseal")}, moved (dead) ${count("move")}, marked dead (does not open) ${count("dead")}, kept (new address has a session) ${count("taken")}`);

    if (args.report) {
      const lines = [
        ...plan.skipped.map(
          (s) =>
            `skipped-${s.reason}\t${s.abstract}\t${s.base}\t${s.abstractUser ?? ""}\t${s.baseUser ?? ""}`,
        ),
        ...lists.conflicts.map((c) => `list-slug-clash\t${c.id}\t${c.address}\t${c.slug}`),
        ...sessions
          .filter((s) => s.action === "taken")
          .map((s) => `session-kept\t${s.session.id}\t${s.session.address}\t${s.base}`),
      ];
      await Bun.write(args.report, `${lines.join("\n")}\n`);
      console.log(`\nreport: ${lines.length} lines in ${args.report}`);
    }

    if (!APPLY) {
      console.log("\ndry run: nothing written");
      return;
    }

    const moveRows = async (
      table: string,
      column: string,
      moves: { id: number; address: string }[],
    ) => {
      let n = 0;
      for (const slice of chunks(moves)) {
        const { rowCount } = await appClient.query(
          `UPDATE ${table} t SET ${column} = v.address FROM unnest($1::int[], $2::citext[]) v(id, address) WHERE t.id = v.id`,
          [slice.map((m) => m.id), slice.map((m) => m.address)],
        );
        n += rowCount ?? 0;
      }
      return n;
    };
    const deleteRows = async (table: string, ids: number[]) =>
      ids.length === 0
        ? 0
        : ((await appClient.query(`DELETE FROM ${table} WHERE id = ANY($1::int[])`, [ids]))
            .rowCount ?? 0);

    await deleteRows(
      "user_address",
      plan.merges.map((m) => m.deleteId),
    );
    // in chunks, never a statement per merge: tens of thousands of round trips take over an hour
    for (const slice of chunks(plan.merges)) {
      await appClient.query(
        `UPDATE user_address t SET address = v.address, nickname = v.nickname, cosmo_id = v.cosmo_id,
           last_cosmo_check = v.last_cosmo_check, user_id = v.user_id, linked_at = v.linked_at,
           is_default = v.is_default, banner_img_url = v.banner_img_url, banner_img_type = v.banner_img_type,
           banner_updated_at = v.banner_updated_at, bio = v.bio, grid_columns = v.grid_columns
         FROM unnest($1::int[], $2::citext[], $3::citext[], $4::int[], $5::timestamptz[], $6::text[],
           $7::timestamptz[], $8::boolean[], $9::text[], $10::text[], $11::timestamptz[], $12::text[], $13::int[])
           v(id, address, nickname, cosmo_id, last_cosmo_check, user_id, linked_at, is_default, banner_img_url,
             banner_img_type, banner_updated_at, bio, grid_columns)
         WHERE t.id = v.id`,
        [
          slice.map((m) => m.keepId),
          slice.map((m) => m.set.address),
          slice.map((m) => m.set.nickname),
          slice.map((m) => m.set.cosmoId),
          slice.map((m) => m.set.lastCosmoCheck),
          slice.map((m) => m.set.userId),
          slice.map((m) => m.set.linkedAt),
          slice.map((m) => m.set.isDefault),
          slice.map((m) => m.set.bannerImgUrl),
          slice.map((m) => m.set.bannerImgType),
          slice.map((m) => m.set.bannerUpdatedAt),
          slice.map((m) => m.set.bio),
          slice.map((m) => m.set.gridColumns),
        ],
      );
    }
    const profilesMoved = await moveRows("user_address", "address", plan.moves);
    await deleteRows("pins", pins.deletes);
    const pinsMoved = await moveRows("pins", "address", pins.moves);
    await deleteRows("locked_objekts", locks.deletes);
    const locksMoved = await moveRows("locked_objekts", "address", locks.moves);
    const listsMoved = await moveRows("lists", "profile_address", lists.moves);
    let eventsMoved = 0;
    const appliedEntries = [...applied];
    for (const slice of chunks(appliedEntries)) {
      const { rowCount } = await appClient.query(
        `UPDATE address_link_event e SET address = v.base FROM unnest($1::citext[], $2::citext[]) v(old, base) WHERE e.address = v.old`,
        [slice.map(([old]) => old), slice.map(([, base]) => base)],
      );
      eventsMoved += rowCount ?? 0;
    }
    let legsMoved = 0;
    for (const { leg, from, to } of legs) {
      const { rowCount } = await appClient.query(
        `UPDATE trade_leg SET from_addresses = $2, to_addresses = $3
         WHERE id = $1 AND transfer_id IS NULL AND verified_at IS NULL`,
        [leg.id, from, to],
      );
      legsMoved += rowCount ?? 0;
    }
    for (const { session, base, plaintext, action } of sessions) {
      if (action === "taken") continue;
      if (action === "reseal") {
        await appClient.query(
          "UPDATE cosmo_session SET cosmo_address = $2, cookie_sealed = $3 WHERE id = $1",
          [session.id, base, seal(plaintext!, key!, sessionAad(session.userId, base))],
        );
      } else if (action === "dead") {
        await appClient.query(
          `UPDATE cosmo_session SET cosmo_address = $2, dead_at = now(), cookie_sealed = NULL,
             last_error = 'session_dead', sync_cursor = NULL, sync_requested_at = NULL WHERE id = $1`,
          [session.id, base],
        );
      } else {
        await appClient.query("UPDATE cosmo_session SET cosmo_address = $2 WHERE id = $1", [
          session.id,
          base,
        ]);
      }
    }
    await appClient.query("COMMIT");
    console.log(
      `${TAG} committed: user_address ${profilesMoved} moved, ${plan.merges.length} merged; pins ${pinsMoved}; ` +
        `locked_objekts ${locksMoved}; lists ${listsMoved}; address_link_event ${eventsMoved}; trade_leg ${legsMoved}; ` +
        `cosmo_session ${sessions.length - count("taken")}`,
    );
  } catch (error) {
    if (APPLY) await appClient.query("ROLLBACK");
    throw error;
  } finally {
    appClient.release();
  }
}

try {
  if (args.indexer) await runIndexer();
  else await runApp();
} finally {
  indexerClient.release();
}
process.exit(0);
