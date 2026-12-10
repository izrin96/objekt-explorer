import { awayChange, type LegResult, type LegRow, stuckChange } from "@repo/api/lib/trade-match";

type Leg = Pick<LegRow, "id" | "untransferable_at" | "away_at">;
type Verified = Extract<LegResult, { kind: "verified" }>;

export function applyStuck<L extends Pick<LegRow, "id">>(
  legs: L[],
  results: Map<number, LegResult>,
  transferableOf: (leg: L) => boolean | undefined,
) {
  for (const leg of legs) {
    if (results.get(leg.id)?.kind === "pending" && transferableOf(leg) === false) {
      results.set(leg.id, { kind: "stuck" });
    }
  }
}

export function tradeNeedsSettle<L extends Leg>(
  tradeLegs: L[],
  results: ReadonlyMap<number, LegResult>,
  transferable: (leg: L) => boolean | undefined,
  missCount: number,
) {
  const decided = tradeLegs.filter((leg) => {
    const result = results.get(leg.id);
    const kind = result?.kind;
    return (
      (kind !== "pending" && kind !== "stuck") ||
      stuckChange(transferable(leg), leg.untransferable_at) !== null ||
      awayChange(result, leg.away_at) !== null
    );
  });
  return decided.length > 0 || missCount > 0;
}

export function partitionOpenLegs<L extends Pick<LegRow, "id">>(
  legs: L[],
  results: ReadonlyMap<number, LegResult>,
  openIds: ReadonlySet<number>,
) {
  return legs.flatMap(
    (
      leg,
    ): (
      | { leg: L; result: Verified; record: true }
      | { leg: L; result: LegResult; record: false }
    )[] => {
      if (!openIds.has(leg.id)) return [];
      const result = results.get(leg.id) ?? { kind: "pending" };
      return result.kind === "verified"
        ? [{ leg, result, record: true }]
        : [{ leg, result, record: false }];
    },
  );
}
