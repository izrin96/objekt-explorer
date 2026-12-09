/**
 * Judges `address_map` entries against the old chain (`script/check-address-map.ts`). An objekt
 * that has not moved since before the chain move sits under its entry's Base address, and the
 * Abstract contract still names the wallet that held it, so the two must be one entry.
 */

export type Verdict =
  /** the Abstract owner is the entry's own Abstract address */
  | "match"
  /** the Abstract contract gave no owner (the call failed or the token is gone) */
  | "unread"
  /** the Abstract owner is the spin or null address */
  | "reserved"
  /** the Abstract owner has another entry onto the same Base address: one of the two is wrong */
  | "shared"
  /** the Abstract owner has an entry onto a different Base address */
  | "mismatch"
  /** the Abstract owner has no entry at all */
  | "unmapped";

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

/**
 * An entry is `wrong` when any of its tokens is, `confirmed` when at least one matches and none is
 * wrong, and `unchecked` when no token could be read.
 */
export function judgeEntry(verdicts: readonly Verdict[]): "confirmed" | "wrong" | "unchecked" {
  if (verdicts.some((verdict) => WRONG.has(verdict))) return "wrong";
  return verdicts.includes("match") ? "confirmed" : "unchecked";
}

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const ZERO_TOPIC = `0x${"0".repeat(64)}`;

export type ReceiptLog = { address: string; topics: readonly string[] };

/**
 * The wallet a transaction minted `tokenId` to on `contract`, or `null` when its logs hold no mint
 * of that token. A transfer the indexer recorded from such a transaction is a re-mint that landed
 * away from the wallet the indexer had the objekt under.
 */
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

export type RemintVerdict =
  /** the map sends the Abstract owner to the wallet Cosmo minted to: the pair is right */
  | "pair-confirmed"
  /** the map sends the Abstract owner to another wallet than the one Cosmo minted to */
  | "pair-differs"
  /** the Abstract owner has no entry */
  | "unmapped"
  | "reserved"
  | "unread";

/**
 * Judges one re-mint against the map: `chainOwner` held the token on Abstract and Cosmo minted it
 * to `receiver` on Base, so the owner's entry should name the receiver. One differing token can be
 * a transfer made on Abstract after Cosmo took its snapshot; several from one owner to one other
 * wallet are a wrong entry.
 */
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
