import type { LegResult, SettledTrade } from "@repo/api/lib/trade-match";
import { wrongCopyNote } from "@repo/api/lib/trade-notes";
import type { ShownSerial } from "@repo/api/schemas/offer";

type Name = (userId: string) => { userId: string; name: string };

export function pickCopies<C>(
  legIds: number[],
  copiesOf: ReadonlyMap<number, C[]>,
  pick: (legId: number, copies: C[]) => C | null,
) {
  return legIds.flatMap((legId) => {
    const copy = pick(legId, copiesOf.get(legId) ?? []);
    return copy ? [copy] : [];
  });
}

export function pickedResult(
  legIds: number[],
  results: ReadonlyMap<number, LegResult>,
  progress: { verified: number; total: number },
  acceptedCount: number,
) {
  return {
    applied: legIds.map((legId): LegResult => results.get(legId) ?? { kind: "pending" }),
    counts: {
      alreadyVerified: progress.verified,
      verified: acceptedCount,
      total: progress.total,
      autoAccepted: acceptedCount,
    },
  };
}

export function legProgress(
  rows: { id: number; verifiedAt: string | null; objektId: string | null }[],
) {
  return {
    askedOf: new Map(rows.map((leg) => [leg.id, leg.objektId ?? ""])),
    progress: {
      verified: rows.filter((leg) => leg.verifiedAt !== null).length,
      total: rows.length,
    },
  };
}

export function autoAcceptNotes(
  settled: SettledTrade,
  accepted: { legId: number; objektId: string }[],
  askedOf: ReadonlyMap<number, string>,
  serialOf: (objektId: string) => ShownSerial,
  progress: { verified: number; total: number },
  name: Name,
) {
  const after = { verified: progress.verified + accepted.length, total: progress.total };
  const { userA, userB } = settled;
  return accepted.flatMap((copy) =>
    [userA, userB].map((userId) =>
      wrongCopyNote(
        settled,
        "wrong_copy_auto_accepted",
        { userId, partner: name(userId === userA ? userB : userA) },
        after,
        { asked: serialOf(askedOf.get(copy.legId) ?? ""), sent: serialOf(copy.objektId) },
      ),
    ),
  );
}
