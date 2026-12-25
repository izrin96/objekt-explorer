import { SET_SIZE_MAX } from "@repo/api/schemas/list";

/** What the owner asks for a set: a price on a sale list, a number of objekts on a have list. */
export type OwnTerms = { price: number | null; asks: number | null };

export const validAsks = (asks: number | null): boolean =>
  asks === null || (Number.isInteger(asks) && asks >= 1 && asks <= SET_SIZE_MAX);

/** What a set asks once it is kept with only `left` of its objekts: an even swap stays even. */
export const keepTerms = (set: OwnTerms & { size: number }, left: number): OwnTerms => ({
  price: set.price,
  asks: set.asks === set.size ? left : set.asks,
});
