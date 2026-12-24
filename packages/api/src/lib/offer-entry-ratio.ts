import type { CandidateItem } from "../schemas/offer";
import type { ListEntryRef } from "./offer-rules";

type Copy = { id: string; slug: string };

/** Which entry sets a copy's terms on a list: the one naming it, else its whole-collection entry. */
export function entryCovering<E extends ListEntryRef>(entries: readonly E[]) {
  const named = new Map<string, E>();
  const whole = new Map<string, E>();
  for (const entry of entries) {
    const of = entry.objektId === null ? whole : named;
    const key = `${entry.listSlug} ${entry.collectionSlug} ${entry.objektId ?? ""}`;
    if (!of.has(key)) of.set(key, entry);
  }
  return (listSlug: string, { id, slug }: Copy): E | undefined =>
    named.get(`${listSlug} ${slug} ${id}`) ?? whole.get(`${listSlug} ${slug} `);
}

type AnyRatio = Pick<CandidateItem, "ratio" | "ratioVaries">;

/** The ratio an any-serial ask carries: only one that every copy it can take asks. */
export function anyRatioOf(
  covering: (copy: Copy) => { ratio: number | null } | undefined,
  copies: readonly Copy[],
): AnyRatio {
  const ratios = new Set(
    copies.flatMap((copy) => {
      const entry = covering(copy);
      return entry ? [entry.ratio] : [];
    }),
  );
  if (ratios.size > 1) return { ratioVaries: true };
  const [ratio] = ratios;
  return ratio == null ? {} : { ratio };
}
