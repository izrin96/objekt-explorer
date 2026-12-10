export type Verdict = "match" | "unread" | "reserved" | "shared" | "mismatch" | "unmapped";

export type Sampled = { abstract: string; base: string; chainOwner: string | null };

export function judgeToken(
  { abstract, base, chainOwner }: Sampled,
  baseOf: ReadonlyMap<string, string>,
  reserved: ReadonlySet<string>,
): Verdict {
  if (chainOwner === null) return "unread";
  const owner = chainOwner.toLowerCase();
  if (owner === abstract.toLowerCase()) return "match";
  if (reserved.has(owner)) return "reserved";
  const mapped = baseOf.get(owner);
  if (mapped === undefined) return "unmapped";
  return mapped.toLowerCase() === base.toLowerCase() ? "shared" : "mismatch";
}

const WRONG: ReadonlySet<Verdict> = new Set(["shared", "mismatch", "unmapped"]);

export function judgeEntry(verdicts: readonly Verdict[]): "confirmed" | "wrong" | "unchecked" {
  if (verdicts.some((verdict) => WRONG.has(verdict))) return "wrong";
  return verdicts.includes("match") ? "confirmed" : "unchecked";
}

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const ZERO_TOPIC = `0x${"0".repeat(64)}`;

export type ReceiptLog = { address: string; topics: readonly string[] };

export function mintedTo(
  logs: readonly ReceiptLog[],
  contract: string,
  tokenId: string,
): string | null {
  const wanted = BigInt(tokenId);
  for (const log of logs) {
    const [topic, from, to, token] = log.topics;
    if (log.address.toLowerCase() !== contract.toLowerCase()) continue;
    if (topic !== TRANSFER_TOPIC || from !== ZERO_TOPIC || !to || !token) continue;
    if (BigInt(token) === wanted) return `0x${to.slice(-40).toLowerCase()}`;
  }
  return null;
}

export type RemintVerdict = "pair-confirmed" | "pair-differs" | "unmapped" | "reserved" | "unread";

export function judgeRemint(
  { chainOwner, receiver }: { chainOwner: string | null; receiver: string },
  baseOf: ReadonlyMap<string, string>,
  reserved: ReadonlySet<string>,
): RemintVerdict {
  if (chainOwner === null) return "unread";
  const owner = chainOwner.toLowerCase();
  if (reserved.has(owner)) return "reserved";
  const mapped = baseOf.get(owner);
  if (mapped === undefined) return "unmapped";
  return mapped.toLowerCase() === receiver.toLowerCase() ? "pair-confirmed" : "pair-differs";
}
