import { collectionCode, type ListRuleDef, ruleParts } from "@repo/api/schemas/list-rule";
import type { ObjektVersion } from "@repo/lib/reprint";

import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

export type RuleFaceText = {
  name: string;
  version: ObjektVersion | null;
  about: string | null;
  count: string;
  viewerHasSome: boolean;
  countIsViewers: boolean;
  prio: string | null;
};

export type RuleFaceCounts = { total: number; matched?: number; sideMatched?: number };

export function ruleFaceText(
  rule: ListRuleDef,
  { artistTitle, total, matched = 0, sideMatched }: RuleFaceCounts & { artistTitle?: string },
): RuleFaceText {
  const { members, title, ...parts } = ruleParts(rule);
  const artist = artistTitle ?? parts.artist;
  const namesMembers = members.length > 0;
  const what = namesMembers ? joinList(members, "either") : title;
  const viewerHasSome = matched > 0;
  const countIsViewers = viewerHasSome && matched !== sideMatched;
  return {
    name: m.trade_rule_any({ what: what || artist }),
    version: rule.version,
    about: [what && artist, namesMembers && title].filter(Boolean).join(" · ") || null,
    count: countIsViewers
      ? m.trade_list_count_you_have({ count: formatCount(matched) })
      : total === 1
        ? m.objekt_count_single()
        : m.objekt_count_multiple({ count: formatCount(total) }),
    viewerHasSome,
    countIsViewers,
    prio:
      rule.prio.length > 0 ? m.rule_prio_line({ members: joinList(rule.prio, "compact") }) : null,
  };
}

export function shortNo(artist: string, season: string | null, collectionNo: string) {
  const code = collectionCode(artist, season ?? "", collectionNo).trim();
  return artist === "idntt" ? code : code.toLowerCase();
}
