import type { ListRuleDef } from "@repo/api/schemas/list-rule";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";

import { ruleFaceText } from "./rule-face-text";

export function useRuleFaceText() {
  const { getArtist } = useCosmoArtist();
  return (rule: ListRuleDef, total: number, matched?: number, stripCount?: number) =>
    ruleFaceText(rule, {
      artistTitle: getArtist(rule.artist)?.title,
      total,
      matched,
      stripCount,
    });
}
