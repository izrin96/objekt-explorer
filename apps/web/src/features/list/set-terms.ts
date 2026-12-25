import { SET_SIZE_MAX } from "@repo/api/schemas/list";

/** What the owner asks for a set: a price on a sale list, a number of objekts on a have list. */
export type OwnTerms = { price: number | null; asks: number | null };

export const validAsks = (asks: number | null): boolean =>
  asks === null || (Number.isInteger(asks) && asks >= 1 && asks <= SET_SIZE_MAX);
