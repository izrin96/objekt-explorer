export function ruleGroups<C extends { slug: string; season: string; collectionNo: string }, O>(
  covered: readonly C[],
  objektOf: (collection: C) => O | undefined,
  wanted: ReadonlySet<string>,
) {
  const groups = new Map<
    string,
    { season: string; collectionNo: string; canMatch: number; objekts: O[] }
  >();
  for (const c of covered) {
    const objekt = objektOf(c);
    if (objekt === undefined) continue;
    const key = `${c.season}\u0000${c.collectionNo}`;
    let group = groups.get(key);
    if (!group) {
      group = { season: c.season, collectionNo: c.collectionNo, canMatch: 0, objekts: [] };
      groups.set(key, group);
    }
    if (wanted.has(c.slug)) group.canMatch += 1;
    group.objekts.push(objekt);
  }
  return [...groups.values()].toSorted(
    (a, b) => a.collectionNo.localeCompare(b.collectionNo) || a.season.localeCompare(b.season),
  );
}

const HEADING_MIN = 3;

export function showsHeadings(groups: readonly { objekts: readonly unknown[] }[]) {
  if (groups.length < 2) return false;
  const cards = groups.reduce((sum, group) => sum + group.objekts.length, 0);
  return cards / groups.length >= HEADING_MIN;
}

const RULE_PAGE = 500;

export function rulePage<
  C extends { slug: string; season: string; collectionNo: string; member: string },
>(
  covered: readonly C[],
  wanted: ReadonlySet<string>,
  { cursor = 0, limit = RULE_PAGE }: { cursor?: number; limit?: number } = {},
) {
  const sorted = covered.toSorted(
    (a, b) => a.member.localeCompare(b.member) || a.slug.localeCompare(b.slug),
  );
  const groups = ruleGroups(sorted, (c) => c, wanted);
  const ordered = groups.flatMap((group) => group.objekts);
  const onPage = new Set(ordered.slice(cursor, cursor + limit).map((c) => c.slug));
  return {
    headed: showsHeadings(groups),
    groups: groups.flatMap((group) => {
      const objekts = group.objekts.filter((c) => onPage.has(c.slug));
      return objekts.length === 0 ? [] : [Object.assign({}, group, { objekts })];
    }),
    nextCursor: cursor + limit < ordered.length ? cursor + limit : undefined,
  };
}
