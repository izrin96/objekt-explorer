export type SetNameParts = {
  members: number;
  first: string;
  runs: { first: string; last: string }[];
  rest: number;
};

const SLUG = /^([^-]+)-(.+)-(\d+)([^-]*)$/;
const SEASON = /^(\D+)(\d+)$/;
// A season not listed here sorts first in its year, as Cool27 did: list one that starts later.
const YEAR_ORDER = ["winter", "spring", "summer", "autumn"];
const NAMED_RUNS = 2;

function parseSlug(slug: string) {
  const [, season = slug, member = slug, number = "0", letter = ""] = SLUG.exec(slug) ?? [];
  const [, seasonName = season, round = "0"] = SEASON.exec(season) ?? [];
  return { slug, member, season, seasonName, round: +round, number: +number, letter };
}

type ParsedSlug = ReturnType<typeof parseSlug>;

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const compareParsed = (a: ParsedSlug, b: ParsedSlug) =>
  compareText(a.member, b.member) ||
  a.round - b.round ||
  YEAR_ORDER.indexOf(a.seasonName) - YEAR_ORDER.indexOf(b.seasonName) ||
  compareText(a.seasonName, b.seasonName) ||
  a.number - b.number ||
  compareText(a.letter, b.letter);

export const compareSetSlugs = (a: string, b: string) => compareParsed(parseSlug(a), parseSlug(b));

function runsOf(sorted: readonly ParsedSlug[]) {
  const runs: ParsedSlug[][] = [];
  for (const next of sorted) {
    const run = runs.find((each) => {
      const last = each.at(-1)!;
      return (
        last.season === next.season &&
        last.letter === next.letter &&
        last.number + 1 === next.number
      );
    });
    if (run) run.push(next);
    else runs.push([next]);
  }
  return runs;
}

const kindsText = (own: readonly ParsedSlug[]) =>
  own.map(({ season, number, letter }) => `${season}-${number}${letter}`).join();

function namedRuns(members: readonly ParsedSlug[][]) {
  const [own, ...others] = members;
  const runs = runsOf(own!);
  if (others.length === 0) return runs.slice(0, NAMED_RUNS);
  const kinds = kindsText(own!);
  const alike = others.every((other) => kindsText(other) === kinds);
  return alike && runs.length <= NAMED_RUNS ? runs : [];
}

export function setNameParts(slugs: readonly string[]): SetNameParts {
  const sorted = [...new Set(slugs)].map(parseSlug).toSorted(compareParsed);
  const members = [...Map.groupBy(sorted, ({ member }) => member).values()];
  const runs = namedRuns(members);
  const covered = runs.length === 0 ? 1 : members.length * runs.flat().length;
  return {
    members: members.length,
    first: sorted[0]!.slug,
    runs: runs.map((run) => ({ first: run[0]!.slug, last: run.at(-1)!.slug })),
    rest: slugs.length - covered,
  };
}
