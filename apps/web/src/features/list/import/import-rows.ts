import { holdsVersion, type ListType } from "@repo/api/schemas/list";
import { IMPORT_ROWS_MAX, IMPORT_TEXT_MAX, type ImportRow } from "@repo/api/schemas/list-import";
import { takesRatio, tradeRatioSchema } from "@repo/api/schemas/trade-ratio";
import { slugifyObjekt } from "@repo/lib";
import { OBJEKT_VERSIONS } from "@repo/lib/reprint";

export type Cell = string | number | boolean | Date | null | undefined;

export type FileProblemReason =
  | "no_objekt"
  | "bad_price"
  | "bad_qyop"
  | "bad_note"
  | "bad_ratio"
  | "bad_serial"
  | "bad_token"
  | "bad_version";

export type FileProblem = { row: number; reason: FileProblemReason };

export type ImportRowsResult =
  | { ok: false; reason: "no_columns" | "too_many_rows" | "empty" }
  | {
      ok: true;
      rows: ImportRow[];
      problems: FileProblem[];
      ruleRows: number;
      unusedColumns: string[];
      labels: Map<number, string>;
    };

type ImportList = { listType: ListType; isProfileBind: boolean };
type Get = (column: string) => Cell;

const VALUE_COLUMNS = ["price", "is_qyop", "note", "ratio", "version"];

export function valueColumnsOf({ listType, isProfileBind }: ImportList) {
  return [
    ...(listType === "sale" ? ["price", "is_qyop", "note"] : []),
    ...(takesRatio(listType) ? ["ratio"] : []),
    ...(holdsVersion(listType, isProfileBind) ? ["version"] : []),
  ];
}

const SERIAL_MAX = 2_147_483_647;
const UNREADABLE = Symbol("unreadable");
type SlugRead = string | typeof UNREADABLE | undefined;

const PRICE = /^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/;
const EXPORTED_UNKNOWN_SERIAL = /^(0|'?-\d+)$/;

const textOf = (cell: Cell) => String(cell ?? "").trim();
const isBlank = (record: readonly Cell[]) => record.every((cell) => textOf(cell) === "");

const fitSlug = (slug: string) =>
  slug !== "" && slug.length <= IMPORT_TEXT_MAX ? slug : UNREADABLE;

function readSlug(get: Get): SlugRead {
  const slug = get("collection_slug");
  if (textOf(slug) !== "")
    return slug instanceof Date ? UNREADABLE : fitSlug(slugifyObjekt(textOf(slug)));

  const id = get("collection_id");
  if (textOf(id) !== "")
    return id instanceof Date ? UNREADABLE : fitSlug(slugifyObjekt(textOf(id)));

  const parts = [get("season"), get("member"), get("collection_no")];
  if (parts.some((part) => textOf(part) === "")) return undefined;
  if (parts.some((part) => part instanceof Date)) return UNREADABLE;
  return fitSlug(slugifyObjekt(parts.map(textOf).join(" ")));
}

function labelOf(get: Get, slug: SlugRead) {
  const id = textOf(get("collection_id"));
  const parts = ["season", "member", "collection_no"].map((name) => textOf(get(name))).join(" ");
  const named = [id, parts].find((name) => slug && slugifyObjekt(name) === slug);
  return named ?? (textOf(get("collection_slug")) || id || parts.trim() || textOf(get("token_id")));
}

function readSerial(cell: Cell) {
  const text = textOf(cell);
  if (text === "") return undefined;
  const serial = /^\d+$/.test(text) ? Number(text) : 0;
  return serial > 0 && serial <= SERIAL_MAX ? serial : UNREADABLE;
}

function readQyop(cell: Cell) {
  const text = textOf(cell).toLowerCase();
  if (text === "true") return true;
  return text === "" || text === "false" ? undefined : UNREADABLE;
}

function fitsFloat32(price: number) {
  const stored = Math.fround(price);
  return stored > 0 && Number.isFinite(stored);
}

function readPrice(cell: Cell) {
  const text = textOf(cell);
  if (text === "") return undefined;
  let price = Number.NaN;
  if (typeof cell === "number") price = cell;
  else if (PRICE.test(text)) price = Number(text.replaceAll(",", ""));
  if (price === 0) return undefined;
  return fitsFloat32(price) ? price : UNREADABLE;
}

function readNote(cell: Cell) {
  if (cell instanceof Date) return UNREADABLE;
  const note = textOf(cell).replace(/^'(?=[=+\-@\t\r])/, "");
  // Postgres refuses a NUL, which would fail the whole save
  if (note.length > IMPORT_TEXT_MAX || note.includes("\0")) return UNREADABLE;
  return note || undefined;
}

function readRatio(cell: Cell) {
  const text = textOf(cell);
  if (text === "") return undefined;
  const ratio = tradeRatioSchema.safeParse(/^\d+$/.test(text) ? Number(text) : null);
  return ratio.success ? ratio.data : UNREADABLE;
}

function readVersion(cell: Cell) {
  const text = textOf(cell).toLowerCase();
  if (text === "") return undefined;
  if (text === "rs") return "reprint";
  return OBJEKT_VERSIONS.find((version) => version === text) ?? UNREADABLE;
}

function readRow(
  row: number,
  get: Get,
  slug: SlugRead,
  { listType, isProfileBind }: ImportList,
): ImportRow | FileProblemReason {
  const entry: ImportRow = { row };
  const tokenId = textOf(get("token_id"));
  if (tokenId !== "") {
    if (!/^\d+$/.test(tokenId) || tokenId.length > IMPORT_TEXT_MAX) return "bad_token";
    entry.tokenId = tokenId;
  } else if (typeof slug !== "string") {
    return "no_objekt";
  }
  if (typeof slug === "string") entry.slug = slug;

  if (isProfileBind && !(entry.tokenId && EXPORTED_UNKNOWN_SERIAL.test(textOf(get("serial"))))) {
    const serial = readSerial(get("serial"));
    if (serial === UNREADABLE) return "bad_serial";
    if (serial !== undefined) entry.serial = serial;
  }

  if (listType === "sale") {
    const isQyop = readQyop(get("is_qyop"));
    if (isQyop === UNREADABLE) return "bad_qyop";
    const price = readPrice(get("price"));
    if (price === UNREADABLE) return "bad_price";
    if (isQyop) entry.isQyop = true;
    else if (price !== undefined) entry.price = price;
    const note = readNote(get("note"));
    if (note === UNREADABLE) return "bad_note";
    if (note !== undefined) entry.note = note;
  }

  if (holdsVersion(listType, isProfileBind)) {
    const version = readVersion(get("version"));
    if (version === UNREADABLE) return "bad_version";
    if (version !== undefined) entry.version = version;
  }

  if (takesRatio(listType)) {
    const ratio = readRatio(get("ratio"));
    if (ratio === UNREADABLE) return "bad_ratio";
    if (ratio !== undefined) entry.ratio = ratio;
  }
  return entry;
}

const holdsValue = (column: string, cell: Cell) =>
  column === "is_qyop" ? readQyop(cell) !== undefined : textOf(cell) !== "";

function readHeader(header: readonly Cell[]) {
  const columns = new Map<string, number>();
  header.forEach((cell, index) => {
    const name = textOf(cell)
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
    if (!columns.has(name)) columns.set(name, index);
  });
  return columns;
}

const namesObjekts = (columns: Map<string, number>) =>
  ["token_id", "collection_slug", "collection_id"].some((name) => columns.has(name)) ||
  ["season", "member", "collection_no"].every((name) => columns.has(name));

export function importRows(
  cells: readonly (readonly Cell[])[],
  list: ImportList,
): ImportRowsResult {
  if (cells.every(isBlank)) return { ok: false, reason: "empty" };
  const columns = readHeader(cells[0]!);
  if (!namesObjekts(columns)) return { ok: false, reason: "no_columns" };

  const used = valueColumnsOf(list);
  const unused = VALUE_COLUMNS.filter((name) => !used.includes(name));
  const filled = new Set<string>();

  const rows: ImportRow[] = [];
  const problems: FileProblem[] = [];
  const labels = new Map<number, string>();
  let ruleRows = 0;

  for (let index = 1; index < cells.length; index++) {
    const record = cells[index]!;
    if (isBlank(record)) continue;
    const row = index + 1;
    const get: Get = (name) => {
      const at = columns.get(name);
      return at === undefined ? undefined : record[at];
    };

    const slug = readSlug(get);
    if (slug === undefined && textOf(get("token_id")) === "" && textOf(get("rule")) !== "") {
      ruleRows++;
      continue;
    }
    if (rows.length + problems.length === IMPORT_ROWS_MAX) {
      return { ok: false, reason: "too_many_rows" };
    }

    for (const name of unused) {
      if (holdsValue(name, get(name))) filled.add(name);
    }
    const label = labelOf(get, slug);
    if (label) labels.set(row, label);

    const read = readRow(row, get, slug, list);
    if (typeof read === "string") problems.push({ row, reason: read });
    else rows.push(read);
  }

  if (rows.length + problems.length + ruleRows === 0) return { ok: false, reason: "empty" };
  return {
    ok: true,
    rows,
    problems,
    ruleRows,
    unusedColumns: unused.filter((name) => filled.has(name)),
    labels,
  };
}
