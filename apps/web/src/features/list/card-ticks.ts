type Copy = { id: string; collectionId: string };

export function idsOfCard(copies: readonly Copy[], collectionId: string): string[] {
  return copies.flatMap((copy) => (copy.collectionId === collectionId ? [copy.id] : []));
}

export function partlyTickedCards(copies: readonly Copy[], ticked: ReadonlySet<string>): string[] {
  return [...Map.groupBy(copies, ({ collectionId }) => collectionId).values()].flatMap((card) => {
    const on = card.filter(({ id }) => ticked.has(id));
    return on.length < card.length ? on.map(({ id }) => id) : [];
  });
}
