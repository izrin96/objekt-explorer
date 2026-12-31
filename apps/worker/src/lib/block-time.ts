import { askChain } from "./chain-rpc";
import { blockTimeOf } from "./seen-until";

/** Base has changed its block interval, so a height can't tell the time. */
export async function blockTime(height: number, rateLimitWaits: number[] = []) {
  const block = await askChain<{ timestamp: string }>(
    "eth_getBlockByNumber",
    [`0x${height.toString(16)}`, false],
    rateLimitWaits,
  );
  return blockTimeOf(block.timestamp);
}
