export function newestSeasonsFirst(oldestFirstByArtist: readonly (readonly string[])[]): string[] {
  const artistGroups: Set<string>[] = [];
  for (const seasons of oldestFirstByArtist) {
    const sharing = artistGroups.find((group) => seasons.some((season) => group.has(season)));
    if (sharing) for (const season of seasons) sharing.add(season);
    else artistGroups.push(new Set(seasons));
  }
  return artistGroups.flatMap((group) => [...group].toReversed());
}
