import { blockTimeOf } from "./seen-until";

const RPC_TIMEOUT_MS = 10_000;
const RATE_LIMIT_WAITS_MS = [500, 1000, 2000, 4000, 8000];

/** A block's own time, from the chain: Base has changed its block interval, so a height can't tell. */
export async function blockTime(height: number) {
  const endpoint = process.env.INDEXER_RPC_ENDPOINT;
  if (!endpoint) throw new Error("INDEXER_RPC_ENDPOINT is not set");
  const ask = () =>
    fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_getBlockByNumber",
        params: [`0x${height.toString(16)}`, false],
      }),
      signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
    });
  let response = await ask();
  for (const wait of RATE_LIMIT_WAITS_MS) {
    if (response.status !== 429) break;
    await Bun.sleep(wait);
    response = await ask();
  }
  if (!response.ok) throw new Error(`RPC ${response.status}`);
  const body = (await response.json()) as { result?: { timestamp?: string } | null };
  const timestamp = body.result?.timestamp;
  if (!timestamp) throw new Error(`no block ${height}`);
  return blockTimeOf(timestamp);
}
