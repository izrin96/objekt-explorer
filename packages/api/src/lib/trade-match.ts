import { AWAY_GRACE_HOURS, COPY_REMIND_HOURS } from "../schemas/offer";
import { HOUR_MS } from "./time";

/**
 * An open leg as the verifier matches it. `objektId` null is any copy of `collectionId`.
 * The address sets are lowercase: the leg's snapshot plus the party's current links.
 */
export type MatchLeg = {
  id: number;
  objektId: string | null;
  collectionId: string | null;
  windowStart: string;
  copyWindowStart: string;
  acceptedAt: string;
  giver: ReadonlySet<string>;
  receiver: ReadonlySet<string>;
};

export type MatchTransfer = {
  /** the indexer's row id: random, and new after a re-index */
  id: string;
  from: string;
  to: string;
  timestamp: string;
  hash: string;
  tokenId: string;
  objektId: string | null;
  collectionId: string | null;
};

export type LegRow = {
  id: number;
  trade_id: number;
  offer_id: number;
  conversation_id: number;
  user_a: string;
  user_b: string;
  from_user_id: string;
  to_user_id: string;
  from_addresses: string[];
  to_addresses: string[];
  from_current: string[];
  to_current: string[];
  collection_slug: string;
  objekt_id: string | null;
  untransferable_at: string | null;
  away_at: string | null;
  window_start: string;
  accepted_at: string;
};

export type SettledTrade = {
  tradeId: number;
  offerId: number;
  conversationId: number;
  userA: string;
  userB: string;
};

const COPY_WINDOW_MARGIN_MS = 10 * 60 * 1000;

export const copyWindowStart = (acceptedAt: string) =>
  new Date(new Date(acceptedAt).getTime() - COPY_WINDOW_MARGIN_MS).toISOString();

export const addressSet = (snapshot: string[], current: string[]) =>
  new Set([...snapshot, ...current].map((address) => address.toLowerCase()));

export const giversOf = (leg: { from_addresses: string[]; from_current: string[] }) =>
  addressSet(leg.from_addresses, leg.from_current);

export type CopyRead = { collectionId: string; givers: string[]; since: string };

export function copyReads(legs: MatchLeg[]): CopyRead[] {
  const reads = new Map<string, CopyRead>();
  for (const leg of legs) {
    const givers = [...leg.giver].toSorted();
    if (leg.collectionId === null || givers.length === 0) continue;
    const key = `${leg.collectionId}|${givers.join(",")}`;
    const seen = reads.get(key);
    if (seen === undefined || Date.parse(leg.copyWindowStart) < Date.parse(seen.since)) {
      reads.set(key, { collectionId: leg.collectionId, givers, since: leg.copyWindowStart });
    }
  }
  return [...reads.values()];
}

/** A transfer's identity across re-indexes: one transaction moves a token at most once. */
export const transferKey = (t: { hash: string; tokenId: string }) => `${t.hash}:${t.tokenId}`;

export type LegResult =
  | { kind: "verified"; transferId: string; txHash: string; objektId: string; at: string }
  | { kind: "broken"; transferId: string; at: string }
  | { kind: "pending"; awaySince?: string }
  | { kind: "stuck" };

const time = (at: string) => new Date(at).getTime();

function byTime(a: MatchTransfer, b: MatchTransfer) {
  return time(a.timestamp) - time(b.timestamp) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/**
 * One token's transfers, sorted by time, in the order its holders passed it on: within one block
 * the indexer's row ids carry no order, so each next move is the one leaving the current holder,
 * starting from `startsWith` (the giver). A move whose sender receives in the same block goes later.
 */
function holderOrder(transfers: MatchTransfer[], startsWith: ReadonlySet<string>) {
  const ordered: MatchTransfer[] = [];
  let holder: string | null = null;
  for (let i = 0; i < transfers.length;) {
    let end = i;
    while (end < transfers.length && transfers[end]!.timestamp === transfers[i]!.timestamp) end++;
    const left = transfers.slice(i, end);
    while (left.length > 0) {
      const receiving = new Set(left.map((t) => t.to));
      const rank = (t: MatchTransfer) =>
        ((holder === null ? startsWith.has(t.from) : t.from === holder) ? 0 : 2) +
        (receiving.has(t.from) ? 1 : 0);
      const next = left.toSorted((a, b) => rank(a) - rank(b) || byTime(a, b))[0]!;
      left.splice(left.indexOf(next), 1);
      ordered.push(next);
      holder = next.to;
    }
    i = end;
  }
  return ordered;
}

const broken = (transfer: MatchTransfer): LegResult => ({
  kind: "broken",
  transferId: transfer.id,
  at: transfer.timestamp,
});

const verified = (transfer: MatchTransfer): LegResult => ({
  kind: "verified",
  transferId: transfer.id,
  txHash: transfer.hash,
  objektId: transfer.tokenId,
  at: transfer.timestamp,
});

function backWithGiver(
  sorted: MatchTransfer[],
  i: number,
  giver: ReadonlySet<string>,
  accepted: number,
) {
  const sent = sorted[i]!;
  if (time(sent.timestamp) >= accepted) return false;
  let holder = sent.to;
  for (const t of sorted.slice(i + 1)) {
    if (time(t.timestamp) >= accepted) break;
    if (t.objektId !== sent.objektId || t.from !== holder) continue;
    holder = t.to;
    if (giver.has(holder)) return true;
  }
  return false;
}

function sentAgain(
  t: MatchTransfer,
  sameToken: readonly MatchTransfer[],
  {
    giver,
    receiver,
    start,
  }: { giver: ReadonlySet<string>; receiver: ReadonlySet<string>; start: number },
  taken: ReadonlySet<string>,
) {
  const key = transferKey(t);
  return sameToken.some(
    (other) =>
      transferKey(other) !== key &&
      time(other.timestamp) >= start &&
      giver.has(other.from) &&
      receiver.has(other.to) &&
      taken.has(transferKey(other)),
  );
}

const graceEnd = (leftAt: string) => time(leftAt) + AWAY_GRACE_HOURS * HOUR_MS;

export function matchLegs(
  legs: MatchLeg[],
  transfers: MatchTransfer[],
  {
    used = new Set<string>(),
    seenUntil = null,
  }: { used?: ReadonlySet<string>; seenUntil?: string | null } = {},
): Matched {
  const taken = new Set(used);
  const sorted = lowered(transfers).toSorted(byTime);
  const byToken = Map.groupBy(sorted, (t) => t.tokenId);
  const results = new Map<number, LegResult>();
  const ordered = legs.toSorted(
    (a, b) =>
      Number(a.objektId === null) - Number(b.objektId === null) ||
      time(a.acceptedAt) - time(b.acceptedAt) ||
      a.id - b.id,
  );

  for (const leg of ordered) {
    const giver = lower(leg.giver);
    const receiver = lower(leg.receiver);
    const start = time(leg.objektId === null ? leg.copyWindowStart : leg.windowStart);
    const accepted = time(leg.acceptedAt);
    const inWindow = (t: MatchTransfer) => time(t.timestamp) >= start && !taken.has(transferKey(t));
    const again = (t: MatchTransfer) =>
      sentAgain(t, byToken.get(t.tokenId) ?? [], { giver, receiver, start }, taken);

    if (leg.objektId !== null) {
      let result: LegResult = { kind: "pending" };
      let away: MatchTransfer | null = null;
      const own = holderOrder(
        sorted.filter((t) => t.objektId === leg.objektId),
        giver,
      );
      for (const [i, t] of own.entries()) {
        if (!inWindow(t)) continue;
        if (away && time(t.timestamp) >= Math.max(graceEnd(away.timestamp), accepted)) {
          result = broken(away);
          break;
        }
        if (giver.has(t.to)) {
          away = null;
          continue;
        }
        if (receiver.has(t.to)) {
          if (!giver.has(t.from) && time(t.timestamp) < accepted) continue;
          if (again(t)) continue;
          if (!backWithGiver(own, i, giver, accepted)) {
            result = verified(t);
            break;
          }
          continue;
        }
        away ??= t;
      }
      if (result.kind === "pending" && away) {
        result =
          seenUntil !== null && time(seenUntil) >= graceEnd(away.timestamp)
            ? broken(away)
            : { kind: "pending", awaySince: away.timestamp };
      }
      if (result.kind === "verified") {
        taken.add(transferKey({ hash: result.txHash, tokenId: result.objektId }));
      }
      results.set(leg.id, result);
      continue;
    }

    const match = sorted.find(
      (t) =>
        t.collectionId === leg.collectionId &&
        inWindow(t) &&
        giver.has(t.from) &&
        receiver.has(t.to) &&
        !again(t),
    );
    if (match) taken.add(transferKey(match));
    results.set(leg.id, match ? verified(match) : { kind: "pending" });
  }
  return { results, taken };
}

type Matched = { results: Map<number, LegResult>; taken: ReadonlySet<string> };

export type NearMiss = { legId: number; txHash: string; objektId: string; at: string };

export function nearMisses(
  legs: MatchLeg[],
  transfers: MatchTransfer[],
  { results, taken }: Matched,
): NearMiss[] {
  const misses: NearMiss[] = [];
  const sorted = lowered(transfers).toSorted(byTime);
  const byToken = Map.groupBy(sorted, (t) => t.tokenId);
  for (const leg of legs) {
    const result = results.get(leg.id);
    if (leg.objektId === null || (result?.kind !== "pending" && result?.kind !== "broken")) {
      continue;
    }
    const giver = lower(leg.giver);
    const receiver = lower(leg.receiver);
    const start = time(leg.copyWindowStart);
    const leftAt = result.kind === "broken" ? result.at : result.awaySince;
    const end = leftAt === undefined ? Infinity : time(leftAt);
    const tokens = new Set<string>();
    for (const t of sorted) {
      if (
        t.collectionId !== leg.collectionId ||
        t.tokenId === leg.objektId ||
        time(t.timestamp) < start ||
        time(t.timestamp) >= end ||
        taken.has(transferKey(t)) ||
        tokens.has(t.tokenId) ||
        !giver.has(t.from) ||
        !receiver.has(t.to) ||
        sentAgain(t, byToken.get(t.tokenId) ?? [], { giver, receiver, start }, taken)
      ) {
        continue;
      }
      tokens.add(t.tokenId);
      misses.push({ legId: leg.id, txHash: t.hash, objektId: t.tokenId, at: t.timestamp });
    }
  }
  return misses;
}

export type RecordedCopy = Omit<NearMiss, "at">;

const recordedKey = (row: RecordedCopy) => `${row.legId}:${row.txHash}:${row.objektId}`;

export function unrecordedMisses(misses: NearMiss[], recordedRows: RecordedCopy[]) {
  const recorded = new Set(recordedRows.map(recordedKey));
  return misses.filter((miss) => !recorded.has(recordedKey(miss)));
}

export function legsAlike(legs: LegRow[], legId: number) {
  const pressed = legs.find((leg) => leg.id === legId);
  if (!pressed) return [];
  return legs.filter(
    (leg) =>
      leg.from_user_id === pressed.from_user_id &&
      leg.to_user_id === pressed.to_user_id &&
      leg.collection_slug === pressed.collection_slug,
  );
}

export function hasUnshownDelivery(
  legs: LegRow[],
  matched: { results: ReadonlyMap<number, LegResult>; nearMisses: NearMiss[] },
  recorded: RecordedCopy[],
) {
  const ids = new Set(legs.map((leg) => leg.id));
  return (
    legs.some((leg) => matched.results.get(leg.id)?.kind === "verified") ||
    unrecordedMisses(matched.nearMisses, recorded).some((miss) => ids.has(miss.legId))
  );
}

function lowered(transfers: MatchTransfer[]) {
  return transfers.map((t) =>
    Object.assign({}, t, { from: t.from.toLowerCase(), to: t.to.toLowerCase() }),
  );
}

function lower(addresses: ReadonlySet<string>) {
  return new Set([...addresses].map((address) => address.toLowerCase()));
}

type TradeOutcome =
  | { status: "in_progress" }
  | { status: "completed" }
  | { status: "cancelled"; reason: "token_moved" | "not_transferable" }
  | { status: "failed" };

export function tradeOutcome(
  results: LegResult[],
  alreadyVerified: number,
  heldCopies: number,
): TradeOutcome {
  const verifiedNow = results.filter((r) => r.kind === "verified").length;
  const sent = alreadyVerified + verifiedNow + heldCopies > 0;
  if (results.some((r) => r.kind === "broken")) {
    return sent ? { status: "failed" } : { status: "cancelled", reason: "token_moved" };
  }
  if (!sent && results.some((r) => r.kind === "stuck")) {
    return { status: "cancelled", reason: "not_transferable" };
  }
  return results.every((r) => r.kind === "verified")
    ? { status: "completed" }
    : { status: "in_progress" };
}

export function stuckChange(
  transferable: boolean | undefined,
  untransferableAt: string | null,
): "stuck" | "clear" | null {
  if (transferable === false && untransferableAt === null) return "stuck";
  if (transferable === true && untransferableAt !== null) return "clear";
  return null;
}

export function legTransferable(result: LegResult | undefined, transferable: boolean | undefined) {
  return result?.kind === "pending" && result.awaySince !== undefined ? true : transferable;
}

export function awayChange(
  result: LegResult | undefined,
  awayAt: string | null,
): "away" | "clear" | null {
  if (result?.kind === "stuck") return awayAt === null ? null : "clear";
  if (result?.kind !== "pending") return null;
  if (result.awaySince === undefined) return awayAt === null ? null : "clear";
  return awayAt !== null && time(awayAt) === time(result.awaySince) ? null : "away";
}

export function expiredOutcome(verifiedLegs: number, heldCopies: number) {
  return verifiedLegs > 0 || heldCopies > 0 ? ("failed" as const) : ("cancelled" as const);
}

export function copyDue(acceptBy: string | null, seenUntil: string | null) {
  return acceptBy !== null && seenUntil !== null && time(acceptBy) <= time(seenUntil);
}

export function copyReminderDue(
  acceptBy: string | null,
  seenUntil: string | null,
  remindedAt: string | null,
) {
  if (acceptBy === null || seenUntil === null || remindedAt !== null) return false;
  if (copyDue(acceptBy, seenUntil)) return false;
  return time(acceptBy) - COPY_REMIND_HOURS * HOUR_MS <= time(seenUntil);
}

type HeldCopy = { id: number; status: string; at: string };

export function firstPending<C extends HeldCopy>(copies: C[], before?: string): C | null {
  const limit = before === undefined ? Infinity : time(before);
  return (
    copies
      .filter((copy) => copy.status === "pending" && time(copy.at) < limit)
      .toSorted((a, b) => time(a.at) - time(b.at) || a.id - b.id)[0] ?? null
  );
}

export function copyRescue<C extends HeldCopy>(result: LegResult, copies: C[]): C | null {
  return result.kind === "broken" ? firstPending(copies, result.at) : null;
}

export function breakAcceptLegs(applied: ReadonlyMap<number, LegResult>): number[] {
  const results = [...applied];
  if (!results.some(([, result]) => result.kind === "broken")) return [];
  return results.flatMap(([legId, result]) =>
    result.kind === "verified" || result.kind === "broken" ? [] : [legId],
  );
}

type DatedCopy = HeldCopy & { acceptBy: string | null };

export function dueCopy<C extends DatedCopy>(copies: C[], seenUntil: string | null): C | null {
  const first = firstPending(copies);
  return first && copyDue(first.acceptBy, seenUntil) ? first : null;
}

export function reminderCopy<C extends DatedCopy & { remindedAt: string | null }>(
  copies: C[],
  seenUntil: string | null,
): C | null {
  const first = firstPending(copies);
  return first && copyReminderDue(first.acceptBy, seenUntil, first.remindedAt) ? first : null;
}

export function legVerifiedNoted(verified: number, autoAccepted: number) {
  return verified > autoAccepted;
}

type WatchSet = {
  objekts: ReadonlySet<string>;
  collections: ReadonlyMap<string, ReadonlySet<string>>;
};

type PublishedTransfer = {
  from?: string | null;
  tokenId?: string | null;
  objekt?: { id?: string | null } | null;
  collection?: { id?: string | null } | null;
};

export function batchMatters(message: string, watch: WatchSet) {
  let batch: unknown;
  try {
    batch = JSON.parse(message);
  } catch {
    return false;
  }
  if (!Array.isArray(batch)) return false;
  return (batch as PublishedTransfer[]).some((t) => {
    const objektId = t?.objekt?.id ?? t?.tokenId;
    const givers = t?.collection?.id == null ? undefined : watch.collections.get(t.collection.id);
    return (
      (objektId != null && watch.objekts.has(objektId)) ||
      (givers !== undefined && t?.from != null && givers.has(t.from.toLowerCase()))
    );
  });
}
