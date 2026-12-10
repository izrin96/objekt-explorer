import { type SpinOutcome, spinOutcome } from "@repo/lib/spin-pairing";

type Transfer = { id: string; from: string; to: string; timestamp: string };

export type SpinRow<O> = {
  transfer: Transfer;
  objekt: O;
  spin?: { outcome: SpinOutcome; reward?: { transfer: Transfer; objekt: O } };
  rewardOf?: string;
};

export type FoldOptions<O> = {
  all: boolean;
  faceted: boolean;
  rewards?: ReadonlyMap<string, { transfer: Transfer; objekt: O }>;
  clock?: number;
};

export function foldSpinRows<O, T extends SpinRow<O>>(rows: T[], options: FoldOptions<O>): T[] {
  const { all, faceted, rewards, clock } = options;
  const drawn = rows.map((row) => withOutcome(row, rewards?.get(row.transfer.id), clock));
  if (!all) return drawn;

  const spinIds = new Set<string>();
  const shown = new Set<string>();
  for (const row of drawn) {
    if (!row.spin) continue;
    spinIds.add(row.transfer.id);
    if (row.spin.reward) shown.add(row.spin.reward.transfer.id);
  }

  return drawn.filter((row) => {
    if (shown.has(row.transfer.id)) return false;
    return row.rewardOf === undefined || faceted || spinIds.has(row.rewardOf);
  });
}

function withOutcome<O, T extends SpinRow<O>>(
  row: T,
  liveReward: { transfer: Transfer; objekt: O } | undefined,
  clock: number | undefined,
): T {
  if (!row.spin || row.spin.outcome !== "pending") return row;
  if (liveReward) return { ...row, spin: { outcome: "reward", reward: liveReward } };
  if (
    clock !== undefined &&
    spinOutcome(Date.parse(row.transfer.timestamp), false, clock) === "broke"
  )
    return { ...row, spin: { outcome: "broke" } };
  return row;
}
