import * as z from "zod";

import { reprintSchema } from "./common/objekt";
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
});
export type ImportResult = z.infer<typeof importEntriesOutputSchema>;
