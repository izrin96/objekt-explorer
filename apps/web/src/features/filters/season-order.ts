/** Artists that share season names, such as tripleS and ARTMS, count as one block. */
export function newestSeasonsFirst(oldestFirstByArtist: readonly (readonly string[])[]): string[] {
  const blocks: Set<string>[] = [];
  for (const seasons of oldestFirstByArtist) {
    const shared = blocks.find((block) => seasons.some((season) => block.has(season)));
    if (shared) for (const season of seasons) shared.add(season);
    else blocks.push(new Set(seasons));
  }
  return blocks.flatMap((block) => [...block].toReversed());
}
