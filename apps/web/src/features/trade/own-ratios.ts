import type { ListRuleDef } from "@repo/api/schemas/list-rule";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { ratioName, ratioSideOf } from "@/features/list/ratio-text";
import { collectionName } from "@/features/objekt/collection-name";
import { m } from "@/paraglide/messages";

import type { PersonPostData, PostSideData } from "./post-types";

type Side = Pick<PostSideData, "role"> & {
  list: Pick<PostSideData["list"], "id">;
  rules: readonly { ruleId: number; rule: ListRuleDef }[];
};

/** Which of an opened post's objekts have a ratio of their own: the one by name, or that some do. */
export function ownRatiosText(
  { count, only }: PersonPostData["ownRatios"],
  sides: readonly Side[],
  collections: Readonly<Record<string, ValidObjekt | undefined>>,
  ruleText: (rule: ListRuleDef) => string,
): string | null {
  if (count === 0) return null;
  if (!only) return m.ratio_marked();
  const side = sides.find(({ list }) => list.id === only.listId);
  const ratioSide = side ? ratioSideOf(side.role) : null;
  if (!side || !ratioSide) return null;
  if (only.slug !== undefined) {
    const base = collectionName(only.slug, collections[only.slug]);
    const name = only.serial === undefined ? base : `${base} #${only.serial}`;
    return ratioName(only.ratio, ratioSide, { owner: false, name });
  }
  const rule = side.rules.find(({ ruleId }) => ruleId === only.ruleId)?.rule;
  return rule ? m.ratio_only_rule({ give: only.ratio, rule: ruleText(rule) }) : null;
}
