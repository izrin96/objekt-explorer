import { FetchError } from "ofetch";

import type { heartbeat } from "./log";

export type LookupBeat = Pick<ReturnType<typeof heartbeat>, "count">;
export type TokenAnswer = "ours" | "foreign" | "not found";

const LOOKUPS = "Cosmo lookups";
const NOT_FOUND = "not found";

export function showLookupZeros(beat: LookupBeat) {
  beat.count(LOOKUPS, 0);
  beat.count(NOT_FOUND, 0);
}

export async function countedLookup(
  fetchSlug: () => Promise<string>,
  targetSlug: string,
  beat: LookupBeat,
): Promise<TokenAnswer> {
  beat.count(LOOKUPS);
  try {
    return (await fetchSlug()) === targetSlug ? "ours" : "foreign";
  } catch (error) {
    if (!(error instanceof FetchError) || error.status !== 404) throw error;
    beat.count(NOT_FOUND);
    return "not found";
  }
}
