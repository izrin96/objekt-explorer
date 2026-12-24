const RULE_SAMPLES = 3;

type Wanted = { id: number; slug: string };
type Beats = (entry: Wanted, other: Wanted) => boolean;

function memberPartOrSlug(slug: string) {
  const start = slug.indexOf("-") + 1;
  const end = slug.lastIndexOf("-");
  return start > 0 && end > start ? slug.slice(start, end) : slug;
}

function bestOfEachMember(wanted: readonly Wanted[], beats: Beats) {
  const best = new Map<string, Wanted>();
  for (const entry of wanted) {
    const member = memberPartOrSlug(entry.slug);
    const other = best.get(member);
    if (!other || beats(entry, other)) best.set(member, entry);
  }
  return [...best.values()].toSorted((a, b) => (beats(a, b) ? -1 : 1));
}

function bestNotPicked(wanted: readonly Wanted[], picked: readonly string[], beats: Beats) {
  let best: Wanted | undefined;
  for (const entry of wanted) {
    if (!picked.includes(entry.slug) && (!best || beats(entry, best))) best = entry;
  }
  return best;
}

export function ruleSamples(
  wanted: readonly Wanted[],
  viewerHas: (slug: string) => boolean = () => false,
) {
  const beats: Beats = (entry, other) => {
    const has = viewerHas(entry.slug);
    return has === viewerHas(other.slug) ? entry.id > other.id : has;
  };
  const picked = bestOfEachMember(wanted, beats)
    .slice(0, RULE_SAMPLES)
    .map((entry) => entry.slug);
  while (picked.length < RULE_SAMPLES) {
    const next = bestNotPicked(wanted, picked, beats);
    if (!next) break;
    picked.push(next.slug);
  }
  return picked;
}
