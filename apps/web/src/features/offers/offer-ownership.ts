export function hasOtherOwner(owners: readonly (string | null)[], userId: string) {
  return owners.some((owner) => owner !== userId);
}

export function hasForeignList(
  lists: readonly string[],
  owners: readonly (string | null)[],
  userId: string,
  theirSlugs: ReadonlySet<string>,
) {
  return lists.some((slug, i) => owners[i] !== userId && !theirSlugs.has(slug));
}
