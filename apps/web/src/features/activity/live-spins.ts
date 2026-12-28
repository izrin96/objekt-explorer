import type { ActivityItem, ActivityParams } from "@repo/api/schemas/activity";
import { Addresses } from "@repo/lib";
import { pairSpins, type SpinMint } from "@repo/lib/spin-pairing";

import { getEventKind, type LiveFeed } from "./live-feed";

export function withPendingSpin(item: ActivityItem): ActivityItem {
  return getEventKind(item.transfer.from, item.transfer.to) === "spin" && !item.spin
    ? { ...item, spin: { outcome: "pending" } }
    : item;
}

const asPairingEvent = (item: ActivityItem, address: string): SpinMint => ({
  id: item.transfer.id,
  address,
  at: Date.parse(item.transfer.timestamp),
  artist: item.objekt.artist,
  season: item.objekt.season,
  tx: item.transfer.hash,
});

export function pairLiveRewards(
  prev: LiveFeed,
  key: ActivityParams,
  batch: ActivityItem[],
  loaded: ActivityItem[],
): LiveFeed {
  if (prev.key !== key) return prev;

  const known = [...prev.rows, ...prev.queued, ...loaded, ...batch];
  const claimed = new Set<string>();
  for (const item of known) {
    if (item.spin?.reward) claimed.add(item.spin.reward.transfer.id);
    if (item.rewardOf) claimed.add(item.transfer.id);
  }
  for (const reward of prev.rewards.values()) claimed.add(reward.transfer.id);

  const unclaimedMints = (items: ActivityItem[]) =>
    items.filter(
      ({ transfer }) =>
        getEventKind(transfer.from, transfer.to) === "mint" &&
        transfer.to !== Addresses.SPIN &&
        !claimed.has(transfer.id),
    );
  const arrived = new Set(unclaimedMints(batch).map(({ transfer }) => transfer.hash));
  if (arrived.size === 0) return prev;
  // the socket sends one transfer at a time, so a batch can hold only part of a transaction
  const mints = new Map(
    unclaimedMints(known)
      .filter(({ transfer }) => arrived.has(transfer.hash))
      .map((item) => [item.transfer.id, item]),
  );

  const settled = new Set(prev.rewards.keys());
  for (const item of known) {
    if (item.spin && item.spin.outcome !== "pending") settled.add(item.transfer.id);
  }
  const pending = new Map<string, ActivityItem>();
  for (const item of known) {
    if (
      getEventKind(item.transfer.from, item.transfer.to) === "spin" &&
      !settled.has(item.transfer.id)
    )
      pending.set(item.transfer.id, item);
  }
  if (pending.size === 0) return prev;

  const pairs = pairSpins(
    [...pending.values()].map((item) => asPairingEvent(item, item.transfer.from)),
    [...mints.values()].map((item) => asPairingEvent(item, item.transfer.to)),
  );
  if (pairs.size === 0) return prev;

  const rewards = new Map(prev.rewards);
  for (const [spinId, mintId] of pairs) {
    const mint = mints.get(mintId)!;
    rewards.set(spinId, { transfer: mint.transfer, objekt: mint.objekt });
  }
  return { ...prev, rewards };
}
