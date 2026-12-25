import { formatCount } from "@/lib/number";
import { joinSentences } from "@/lib/text";
import { m } from "@/paraglide/messages";

import type { OwnTerms } from "./set-terms";

/** What Ungroup asks before it takes these sets apart. */
export function ungroupText(sets: readonly OwnTerms[]): {
  title: string;
  description: string;
  confirm: string;
} {
  const one = sets.length === 1;
  const count = formatCount(sets.length);
  return {
    title: one ? m.list_set_ungroup_title_one() : m.list_set_ungroup_title({ count }),
    description: joinSentences([
      m.list_set_ungroup_desc(),
      sets.some(({ price }) => price !== null) ? m.list_set_ungroup_prices() : null,
      sets.some(({ asks }) => asks !== null) ? m.list_set_ungroup_asks() : null,
    ]),
    confirm: one ? m.list_set_ungroup() : m.list_set_ungroup_many({ count }),
  };
}
