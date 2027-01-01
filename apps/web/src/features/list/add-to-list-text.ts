import { type AddSource, type ListType, WANT_COUNT_MAX } from "@repo/api/schemas/list";
import { truncateAddress } from "@repo/lib/address";
import type { ObjektVersion } from "@repo/lib/reprint";

import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { isSameAddress } from "@/lib/address";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { AddTarget } from "./add-to-list-source";

export function profileLabel(
  profiles: readonly { address: string; nickname?: string | null }[],
  address: string,
) {
  const nickname = profiles.find((p) => isSameAddress(p.address, address))?.nickname;
  return nickname && !isSameAddress(nickname, address) ? `@${nickname}` : truncateAddress(address);
}

export function addHint(a: {
  target: AddTarget;
  profile: string | null;
  here: boolean;
  picking: boolean;
  source: { from: AddSource } | null;
  copies?: { total: number; refused: number };
}) {
  const { target, profile, here, picking, source, copies } = a;
  if (profile === null) return null;
  if (!here) {
    return target.objekts.some(isObjektOwned)
      ? m.list_add_own_copies({ profile })
      : m.list_add_every_copy({ profile });
  }
  if (picking) {
    const refused = copies?.refused ?? 0;
    const pick =
      refused > 0 && refused === copies?.total
        ? null
        : target.combined === true && target.copiesPartial === true
          ? target.oneVersion === true
            ? m.list_add_copies_loading()
            : m.list_add_copies_partial()
          : m.list_add_copies_hint();
    const reason =
      refused > 0 ? m.actions_add_to_list_untransferable({ count: formatCount(refused) }) : null;
    return [reason, pick].filter((part) => part !== null).join(" · ") || null;
  }
  return source?.from.type === "collections" ? m.list_add_every_copy({ profile }) : null;
}

export function addedToast(
  result: {
    entries: readonly { collectionId: string }[];
    skipped: number;
    unowned: number;
    untransferable?: number;
    overLimit?: number;
    turned?: number;
  },
  o: {
    version?: ObjektVersion | null;
    listType: ListType;
    /** a wants-only add from a grid, which Set count has nothing to do with */
    topUp?: boolean;
    dropped: number;
    owner: string | null;
    profileName: (address: string) => string;
  },
) {
  const { entries, skipped } = result;
  const untransferable = result.untransferable ?? 0;
  const overLimit = result.overLimit ?? 0;
  const unowned = result.unowned + o.dropped;
  const turned = result.turned ?? 0;
  const reasons = [
    turned > 0 && o.version
      ? m.want_version_turned({
          count: formatCount(turned),
          version: o.version === "reprint" ? "RS" : m.objekt_original(),
        })
      : null,
    unowned > 0 && o.owner !== null
      ? m.actions_add_to_list_unowned({
          count: formatCount(unowned),
          profile: o.profileName(o.owner),
        })
      : null,
    untransferable > 0
      ? m.actions_add_to_list_untransferable({ count: formatCount(untransferable) })
      : null,
    skipped > 0 ? m.actions_add_to_list_skipped({ count: formatCount(skipped) }) : null,
    skipped > 0 && entries.length === 0 && turned === 0 && o.listType === "want" && !o.topUp
      ? m.want_count_use_set()
      : null,
    overLimit > 0
      ? m.want_count_over_limit({
          count: formatCount(overLimit),
          max: formatCount(WANT_COUNT_MAX),
        })
      : null,
  ].filter((reason) => reason !== null);
  return {
    type: entries.length > 0 || turned > 0 ? ("success" as const) : ("info" as const),
    title:
      entries.length === 1 && entries[0]
        ? m.actions_add_to_list_success_single({ collectionId: entries[0].collectionId })
        : entries.length > 1
          ? m.actions_add_to_list_success_multiple({
              count: formatCount(entries.length),
            })
          : turned > 0
            ? m.want_version_success()
            : m.actions_add_to_list_nothing(),
    description: reasons.length > 0 ? reasons.join(" · ") : undefined,
  };
}
