// Cosmo froze Abstract at this instant and moved to Base, so a transaction's time names its chain.
const BASE_SINCE = Date.parse("2026-12-07T01:00:00Z");
const ABSTRACT_TX = "https://abscan.org/tx/";
const BASE_TX = "https://basescan.org/tx/";

/** `at` is when the transaction happened or was verified; with none known, the current chain. */
export function explorerTxUrl(hash: string, at: string | null) {
  const onAbstract = at !== null && Date.parse(at) < BASE_SINCE;
  return `${onAbstract ? ABSTRACT_TX : BASE_TX}${hash}`;
}
