import * as z from "zod";

import { reprintSchema } from "./common/objekt";
import { versionSchema } from "./list";
import { tradeRatioSchema } from "./trade-ratio";

export const IMPORT_ROWS_MAX = 20_000;
export const IMPORT_TEXT_MAX = 255;
const FIRST_ROW_BELOW_HEADER = 2;

export const IMPORT_PROBLEMS = [
  "unknown",
  "not_held",
  "not_transferable",
  "same_copy",
  "over_limit",
  "one_version",
] as const;
export type ImportProblem = (typeof IMPORT_PROBLEMS)[number];

const importRowSchema = z
  .object({
    row: z.int32().min(FIRST_ROW_BELOW_HEADER),
    tokenId: z.string().min(1).max(IMPORT_TEXT_MAX).optional(),
    slug: z.string().min(1).max(IMPORT_TEXT_MAX).optional(),
    serial: z.int32().positive().optional(),
    price: z.number().min(0).optional(),
    isQyop: z.boolean().optional(),
    note: z.string().max(IMPORT_TEXT_MAX).optional(),
    ratio: tradeRatioSchema.optional(),
    /** read by a list that takes a version; a tab from before it sends none */
    version: versionSchema.optional(),
  })
  .refine((row) => row.tokenId !== undefined || row.slug !== undefined);
export type ImportRow = z.infer<typeof importRowSchema>;

export const importEntriesInputSchema = z.object({
  slug: z.string(),
  rows: importRowSchema
    .array()
    .min(1)
    .max(IMPORT_ROWS_MAX)
    .refine((rows) => new Set(rows.map(({ row }) => row)).size === rows.length),
  /** a tab from before versions sends none: its preview can't show a price change, so none is made */
  reprices: z.boolean().optional(),
});

export const importEntriesOutputSchema = z.object({
  added: z.number(),
  onListRows: z.number().array(),
  problems: z.object({ row: z.number(), reason: z.enum(IMPORT_PROBLEMS) }).array(),
  pins: z
    .object({
      row: z.number(),
      tokenId: z.string(),
      serial: z.number().nullable(),
      serialEstimated: z.boolean(),
      reprint: reprintSchema,
    })
    .array(),
  /** one for each version on the list whose ask the file changes; `row` is the last of `rows` */
  repriced: z
    .object({
      row: z.number(),
      rows: z.number().array(),
      price: z.number().nullable(),
      isQyop: z.boolean(),
      note: z.string().nullable(),
    })
    .array()
    .optional(),
  /** rows whose own price or note gave way to a later row's */
  overruled: z.number().array().optional(),
});
export type ImportResult = z.infer<typeof importEntriesOutputSchema>;
