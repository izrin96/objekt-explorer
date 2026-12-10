import type { SettledTrade } from "@repo/api/lib/trade-match";

type Progress = { verified: number; total: number };

export function expiryPlan(before: Progress, acceptedCount: number) {
  const progress = { verified: before.verified + acceptedCount, total: before.total };
  return progress.verified === progress.total
    ? { complete: true as const }
    : { complete: false as const, progress };
}

export function expiryNotes(
  settled: SettledTrade,
  status: "failed" | "cancelled",
  progress: Progress,
  name: (userId: string) => { userId: string; name: string },
) {
  const { tradeId, offerId, conversationId, userA, userB } = settled;
  const parties = [userA, userB];
  return {
    notes: parties.map((userId) => ({
      type: "trade" as const,
      userId,
      payload: {
        tradeId,
        offerId,
        conversationId,
        event: status,
        reason: "expired" as const,
        progress,
        partner: name(userId === userA ? userB : userA),
      },
    })),
    reputations: status === "failed" ? parties : [],
  };
}
