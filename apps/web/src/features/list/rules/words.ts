import { type ListRuleDef, ruleLabel } from "@repo/api/schemas/list-rule";
import type { ObjektVersion } from "@repo/lib/reprint";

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

export const versionWord = (version: ObjektVersion) =>
  version === "reprint" ? "RS" : m.objekt_original();

export function fadedNote(version: ObjektVersion | null, isOwner: boolean) {
  if (version === null) return isOwner ? m.rule_faded_note() : m.rule_faded_note_theirs();
  const word = { version: versionWord(version) };
  return isOwner ? m.rule_faded_version(word) : m.rule_faded_version_theirs(word);
}

export const emptyRuleText = (version: ObjektVersion | null | undefined) =>
  version === "reprint" ? m.rule_no_reprints() : m.rule_no_collections();

export const shortNo = (season: string | null, collectionNo: string) =>
  `${
    season
      ? season
          .charAt(0)
          .toLowerCase()
          .repeat(Number(season.slice(-2)) || 1)
      : ""
  }${collectionNo.replace(/[A-Z]$/, "")}`;
