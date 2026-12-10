type TransferKey = { hash: string; tokenId: string; from: string; to: string };

export function createRecentTransfers(ttlMs: number) {
  const seen = new Map<string, number>();
  return <T extends TransferKey>(transfers: T[], now = Date.now()): T[] => {
    for (const [key, expires] of seen) {
      if (expires > now) break;
      seen.delete(key);
    }
    return transfers.filter((t) => {
      const key = `${t.hash}:${t.tokenId}:${t.from}:${t.to}`;
      if (seen.has(key)) return false;
      seen.set(key, now + ttlMs);
      return true;
    });
  };
}
