import { describe, expect, test } from "bun:test";
import { deflateRawSync } from "node:zlib";

import { importRows } from "./import-rows";
import { IMPORT_FILE_BYTES_MAX, readImportFile } from "./read-file";

function zip(files: Record<string, string>) {
  const locals: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [path, content] of Object.entries(files)) {
    const name = Buffer.from(path);
    const data = deflateRawSync(content);
    // version, flags, method, time, date, crc, both sizes, name and extra length
    const common = Buffer.alloc(26);
    common.writeUInt16LE(20, 0);
    common.writeUInt16LE(8, 4);
    common.writeUInt32LE(Bun.hash.crc32(content), 10);
    common.writeUInt32LE(data.length, 14);
    common.writeUInt32LE(Buffer.byteLength(content), 18);
    common.writeUInt16LE(name.length, 22);

    const local = Buffer.alloc(4);
    local.writeUInt32LE(0x04034b50);
    locals.push(local, common, name, data);

    const start = Buffer.alloc(6);
    start.writeUInt32LE(0x02014b50);
    start.writeUInt16LE(20, 4);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    directory.push(start, common, tail, name);
    offset += 30 + name.length + data.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...locals, central, end]));
}

type Value =
  | string
  | number
  | boolean
  | { date: number }
  | { formattedBlank: true }
  | { error: string }
  | null;
const FORMATTED_BLANK: Value = { formattedBlank: true };

function sheetXml(rows: Value[][], shared: string[]) {
  const cell = (value: Value, ref: string) => {
    if (value === null) return "";
    if (typeof value === "number") return `<c r="${ref}"><v>${value}</v></c>`;
    if (typeof value === "boolean") return `<c r="${ref}" t="b"><v>${Number(value)}</v></c>`;
    if (typeof value === "object" && "error" in value) {
      return `<c r="${ref}" t="e"><f>A1</f><v>${value.error}</v></c>`;
    }
    if (typeof value === "object" && "formattedBlank" in value) return `<c r="${ref}" s="1"/>`;
    if (typeof value === "object") return `<c r="${ref}" s="1"><v>${value.date}</v></c>`;
    shared.push(value);
    return `<c r="${ref}" t="s"><v>${shared.length - 1}</v></c>`;
  };
  const body = rows.map((values, i) => {
    if (values.length === 0) return "";
    const cells = values.map((value, j) => cell(value, `${String.fromCharCode(65 + j)}${i + 1}`));
    return `<row r="${i + 1}">${cells.join("")}</row>`;
  });
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${body.join("")}</sheetData></worksheet>`;
}

function workbook(...sheets: Value[][][]) {
  const shared: string[] = [];
  const relations = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const files: Record<string, string> = {};
  const reversedIds = sheets.map((_, i) => sheets.length - i);
  sheets.forEach((rows, i) => {
    files[`xl/worksheets/sheet${reversedIds[i]}.xml`] = sheetXml(rows, shared);
  });
  files["xl/workbook.xml"] = `<workbook xmlns:r="${relations}"><sheets>${reversedIds
    .map((id) => `<sheet name="S${id}" sheetId="${id}" r:id="rId${id}"/>`)
    .join("")}</sheets></workbook>`;
  const relation = (id: string, type: string, target: string) =>
    `<Relationship Id="${id}" Type="${relations}/${type}" Target="${target}"/>`;
  files["xl/_rels/workbook.xml.rels"] = `<Relationships>${reversedIds
    .map((id) => relation(`rId${id}`, "worksheet", `worksheets/sheet${id}.xml`))
    .join("")}${relation("rIdS", "sharedStrings", "sharedStrings.xml")}${relation(
    "rIdT",
    "styles",
    "styles.xml",
  )}</Relationships>`;
  files["xl/sharedStrings.xml"] = `<sst>${shared
    .map((text) => `<si><t xml:space="preserve">${text}</t></si>`)
    .join("")}</sst>`;
  files["xl/styles.xml"] =
    `<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`;
  return zip(files);
}

const read = (name: string, content: string | Uint8Array<ArrayBuffer>) =>
  readImportFile(new File([content], name));

async function cellsOf(name: string, content: string | Uint8Array<ArrayBuffer>) {
  const result = await read(name, content);
  if (!result.ok) throw new Error(result.reason);
  return result.cells;
}

describe("readImportFile: .xlsx", () => {
  test("reads the first sheet of the workbook, not the second", async () => {
    const file = workbook([["collection_slug"], ["first"]], [["collection_slug"], ["second"]]);
    expect(await cellsOf("list.xlsx", file)).toEqual([["collection_slug"], ["first"]]);
  });

  test("text stays text, numbers, booleans and dates keep their type", async () => {
    const file = workbook([
      ["token_id", "price", "is_qyop", "note"],
      ["0012", 1250.5, true, { date: 45000 }],
      ["7", 5000, false, "0.50"],
    ]);
    expect(await cellsOf("LIST.XLSX", file)).toEqual([
      ["token_id", "price", "is_qyop", "note"],
      ["0012", 1250.5, true, new Date("2023-03-15T00:00:00Z")],
      ["7", 5000, false, "0.50"],
    ]);
  });

  test("a formula error reads as a blank cell", async () => {
    const file = workbook([
      ["collection_slug", "price", "note"],
      ["a", { error: "#REF!" }, "x"],
    ]);
    expect(await cellsOf("list.xlsx", file)).toEqual([
      ["collection_slug", "price", "note"],
      ["a", null, "x"],
    ]);
  });

  test("blank rows keep their place, so row numbers stay the spreadsheet's", async () => {
    const file = workbook([
      ["collection_slug", "price"],
      ["a", 1],
      [],
      [FORMATTED_BLANK, FORMATTED_BLANK],
      ["b", 2],
      [],
      [],
      ["c", null],
      [],
      [FORMATTED_BLANK, null],
    ]);
    const cells = await cellsOf("list.xlsx", file);
    expect(cells).toHaveLength(8);
    const result = importRows(cells, { listType: "sale", isProfileBind: false });
    expect(result.ok && result.rows).toEqual([
      { row: 2, slug: "a", price: 1 },
      { row: 5, slug: "b", price: 2 },
      { row: 8, slug: "c" },
    ]);
  });

  test("row numbers hold across the chunks a large sheet is parsed in", async () => {
    const rows: Value[][] = [["collection_slug"]];
    for (let i = 2; i <= 20_000; i++) rows.push(i % 7 === 0 ? [] : [`row-${i}`]);
    const cells = await cellsOf("list.xlsx", workbook(rows));
    expect(cells).toHaveLength(rows.length);
    expect(cells.flatMap((cell, i) => (cell[0] === `row-${i + 1}` ? [] : [i + 1]))).toEqual([
      1,
      ...Array.from({ length: Math.floor(20_000 / 7) }, (_, i) => (i + 1) * 7),
    ]);
  });

  test("an empty sheet has no cells", async () => {
    expect(await cellsOf("list.xlsx", workbook([]))).toEqual([]);
  });
});

describe("readImportFile: CSV", () => {
  test.each(["list.csv", "list.CSV"])("%s is read as CSV", async (name) => {
    expect(await cellsOf(name, "\uFEFFa\tb\n1\t한글")).toEqual([
      ["a", "b"],
      ["1", "한글"],
    ]);
  });

  test("a quote that never closes refuses the file", async () => {
    expect(await read("list.csv", 'a,note\n1,"mint\n2,x\n3,y\n')).toEqual({
      ok: false,
      reason: "damaged",
    });
  });

  test("a file that isn't UTF-8 is refused", async () => {
    const eucKr = new Uint8Array([0x61, 0x0a, 0xc7, 0xd1]);
    expect(await read("list.csv", eucKr)).toEqual({ ok: false, reason: "encoding" });
  });
});

describe("readImportFile: refusals", () => {
  test.each(["list.xls", "list.XLS"])("%s is an old Excel file", async (name) => {
    expect(await read(name, "a")).toEqual({ ok: false, reason: "xls" });
  });

  test.each(["list.pdf", "list.ods", "list.xlsm", "csv", "list"])(
    "%s is another type",
    async (name) => {
      expect(await read(name, "a")).toEqual({ ok: false, reason: "type" });
    },
  );

  test("over 5 MB, and not at it", async () => {
    expect(IMPORT_FILE_BYTES_MAX).toBe(5 * 1024 * 1024);
    const bytes = new Uint8Array(IMPORT_FILE_BYTES_MAX + 1).fill(0x61);
    for (const name of ["list.csv", "list.xlsx"]) {
      expect(await read(name, bytes)).toEqual({ ok: false, reason: "size" });
    }
    expect((await read("list.csv", bytes.subarray(1))).ok).toBe(true);
  });

  test.each([
    ["plain text", new TextEncoder().encode("a,b\n1,2")],
    ["no bytes", new Uint8Array()],
    ["a broken zip", new Uint8Array([0x50, 0x4b, 0x03, 0x04, 1, 2, 3])],
    ["a truncated workbook", workbook([["a"]]).slice(0, 200)],
    ["a zip that is no workbook", zip({ "a.xml": "<a/>" })],
  ])("%s named .xlsx is a damaged workbook", async (_, bytes) => {
    expect(await read("list.xlsx", bytes)).toEqual({ ok: false, reason: "damaged" });
  });

  test("an .xls under an .xlsx name is an old Excel file", async () => {
    const bytes = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
    expect(await read("list.xlsx", bytes)).toEqual({ ok: false, reason: "xls" });
  });
});
