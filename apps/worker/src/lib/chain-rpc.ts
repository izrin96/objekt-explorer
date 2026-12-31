const RPC_TIMEOUT_MS = 10_000;

export async function askChain<T>(method: string, params: unknown[], rateLimitWaits: number[]) {
  const endpoint = process.env.INDEXER_RPC_ENDPOINT;
  if (!endpoint) throw new Error("INDEXER_RPC_ENDPOINT is not set");
  const ask = () =>
    fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: AbortSignal.timeout(RPC_TIMEOUT_MS),
    });
  let response = await ask();
  for (const wait of rateLimitWaits) {
    if (response.status !== 429) break;
    await Bun.sleep(wait);
    response = await ask();
  }
  if (!response.ok) throw new Error(`RPC ${response.status}`);
  const body = (await response.json()) as { result?: T | null };
  if (!body.result) throw new Error(`${method} found nothing for ${String(params[0])}`);
  return body.result;
}
