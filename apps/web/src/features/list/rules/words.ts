import { type ListRuleDef, ruleLabel } from "@repo/api/schemas/list-rule";

import { m } from "@/paraglide/messages";

export const ruleText = (rule: ListRuleDef) =>
  ruleLabel(rule, {
    anyMember: m.rule_word_any_member(),
    anySeason: m.rule_word_any_season(),
    anyClass: m.rule_word_any_class(),
  });

export const shortNo = (season: string | null, collectionNo: string) =>
  `${
    season
      ? season
          .charAt(0)
          .toLowerCase()
          .repeat(Number(season.slice(-2)) || 1)
      : ""
  }${collectionNo.replace(/[A-Z]$/, "")}`;
