import { type ListRuleDef, ruleLabel } from "@repo/api/schemas/list-rule";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { m } from "@/paraglide/messages";

/** A rule's label with the artist written as the site writes it; Discord and CSV lines use `ruleLine`. */
export function useRuleText() {
  const { getArtist } = useCosmoArtist();
  return (rule: ListRuleDef) =>
    ruleLabel(rule, {
      anyMember: m.rule_word_any_member(),
      anySeason: m.rule_word_any_season(),
      anyClass: m.rule_word_any_class(),
      artistTitle: (artist) => getArtist(artist)?.title,
    });
}

export const shortNo = (season: string | null, collectionNo: string) =>
  `${
    season
      ? season
          .charAt(0)
          .toLowerCase()
          .repeat(Number(season.slice(-2)) || 1)
      : ""
  }${collectionNo.replace(/[A-Z]$/, "")}`;
