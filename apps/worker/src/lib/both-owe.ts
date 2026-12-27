type Owed = { tradeId: number; userId: string };

/** The parties of every trade that both of them still owe on, by trade. */
export function partiesOwingBoth(owed: Owed[]): Map<number, string[]> {
  const byTrade = new Map<number, Set<string>>();
  for (const { tradeId, userId } of owed) {
    byTrade.set(tradeId, (byTrade.get(tradeId) ?? new Set()).add(userId));
  }
  return new Map(
    [...byTrade].filter(([, users]) => users.size > 1).map(([id, users]) => [id, [...users]]),
  );
}
