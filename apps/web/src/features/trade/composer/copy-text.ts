import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

export type CopyCounts = {
  carried: number;
  leftOut: number;
  skipped: number;
  /** missing from a server that does not count rules yet */
  rules?: number;
  unit: "copies" | "collections";
};

function countText(n: number, one: () => string, many: (p: { count: string }) => string) {
  if (n === 0) return [];
  return [n === 1 ? one() : many({ count: formatCount(n) })];
}

function addedOf({ carried, rules = 0, unit }: CopyCounts) {
  const what = [
    ...(unit === "copies"
      ? countText(carried, m.trade_composer_count_copy_one, m.trade_composer_count_copies)
      : countText(
          carried,
          m.trade_composer_count_collection_one,
          m.trade_composer_count_collections,
        )),
    ...countText(rules, m.trade_composer_count_rule_one, m.trade_composer_count_rules),
  ];
  return what.length > 0 ? joinList(what, "compact") : null;
}

// without a count of rules, collections alone can't tell that a want list would bring nothing
const addsNothing = ({ carried, rules, unit }: CopyCounts) =>
  carried === 0 && (rules === 0 || (rules === undefined && unit === "copies"));

export function copyPreviewText(counts: CopyCounts): string {
  const added = addedOf(counts);
  return [
    added !== null
      ? m.trade_composer_copy_adds({ what: added })
      : addsNothing(counts)
        ? m.trade_composer_copy_adds_nothing()
        : null,
    counts.leftOut > 0
      ? m.trade_composer_copy_leaves_out({ count: formatCount(counts.leftOut) })
      : null,
    counts.skipped > 0
      ? m.trade_composer_copy_already({ count: formatCount(counts.skipped) })
      : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

export function copyDoneText(counts: CopyCounts): string {
  const added = addedOf(counts);
  return [
    added !== null
      ? m.trade_composer_copied_added({ what: added })
      : addsNothing(counts)
        ? m.trade_composer_copied_nothing()
        : m.trade_composer_copied(),
    counts.leftOut > 0
      ? m.trade_composer_copied_left_out({ count: formatCount(counts.leftOut) })
      : null,
    counts.skipped > 0
      ? m.trade_composer_copied_already({ count: formatCount(counts.skipped) })
      : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}
