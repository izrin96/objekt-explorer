import { SET_SIZE_MAX } from "@repo/api/schemas/list";

export type OwnTerms = { price: number | null; asks: number | null };

export const validAsks = (asks: number | null): boolean =>
  asks === null || (Number.isInteger(asks) && asks >= 1 && asks <= SET_SIZE_MAX);

export const keepTerms = (set: OwnTerms & { size: number }, left: number): OwnTerms => ({
  price: set.price,
  asks: set.asks === set.size ? left : set.asks,
});
