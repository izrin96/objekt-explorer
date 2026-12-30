export type FilledRatio = { id: number; give: number; get: number };

const isRatio = (value: unknown) => Number.isInteger(value) && Number(value) >= 1;

const isFilled = (row: unknown): row is FilledRatio =>
  typeof row === "object" &&
  row !== null &&
  "id" in row &&
  "give" in row &&
  "get" in row &&
  [row.id, row.give, row.get].every(isRatio);

export function filledRatios(text: string): FilledRatio[] {
  const rows: unknown = JSON.parse(text);
  if (!Array.isArray(rows) || !rows.every(isFilled))
    throw new Error("not a record of filled posts");
  return rows;
}
