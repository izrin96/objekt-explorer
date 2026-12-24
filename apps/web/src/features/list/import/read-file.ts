import type { Cell } from "./import-rows";
import { parseCsv } from "./parse-csv";

export const IMPORT_FILE_BYTES_MAX = 5 * 1024 * 1024;

export type ReadImportFileResult =
  | { ok: true; cells: Cell[][] }
  | { ok: false; reason: "type" | "xls" | "size" | "encoding" | "damaged" };

const loadExcelReader = () => import("read-excel-file/browser");

async function readWorkbook(file: File): Promise<ReadImportFileResult> {
  const { InvalidInputError, readSheet } = await loadExcelReader();
  try {
    return { ok: true, cells: (await readSheet(file)) as Cell[][] };
  } catch (error) {
    // an `.xls` under another name, or a password-protected workbook, which has the same container
    const old = error instanceof InvalidInputError && error.code === "XLS_FILE_NOT_SUPPORTED";
    return { ok: false, reason: old ? "xls" : "damaged" };
  }
}

export async function readImportFile(file: File): Promise<ReadImportFileResult> {
  const extension = /\.([^.]+)$/.exec(file.name)?.[1]?.toLowerCase() ?? "";
  if (extension === "xls") return { ok: false, reason: "xls" };
  if (extension !== "xlsx" && extension !== "csv") return { ok: false, reason: "type" };
  if (file.size > IMPORT_FILE_BYTES_MAX) return { ok: false, reason: "size" };
  if (extension === "xlsx") return readWorkbook(file);

  const bytes = await file.arrayBuffer();
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const cells = parseCsv(text);
    if (cells === "unclosed_quote") return { ok: false, reason: "damaged" };
    return { ok: true, cells };
  } catch {
    return { ok: false, reason: "encoding" };
  }
}
