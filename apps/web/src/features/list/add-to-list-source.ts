import {
  type AddSource,
  type PublicList,
  type addToListInputSchema,
  takesVersion,
} from "@repo/api/schemas/list";
import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { ListEntryFields, OwnedObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import type * as z from "zod";

import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { allReprints, isReprint } from "@/features/objekt/reprint";
import { isSameAddress } from "@/lib/address";

export type AddableObjekt = ValidObjekt & Partial<ListEntryFields>;

export type AddTarget = {
  objekts: AddableObjekt[];
  combined?: boolean;
  copies?: OwnedObjekt[];
  copiesPartial?: boolean;
  oneVersion?: boolean;
  saleOnly?: { profiles: readonly string[] | null };
  /** wants only, each raised to its count and never lowered */
  wantOnly?: { counts: ReadonlyMap<string, number>; version: ObjektVersion | null };
};

type TargetList = Pick<PublicList, "isProfileBind" | "profileAddress">;

export function isBoundHere(list: TargetList, address: string | undefined): boolean {
  return list.isProfileBind && isSameAddress(list.profileAddress, address);
}

export function pickerLists<
  T extends Pick<PublicList, "listType" | "isProfileBind" | "profileAddress">,
>(lists: T[], saleOnly: AddTarget["saleOnly"], wantOnly?: AddTarget["wantOnly"]): T[] {
  if (wantOnly) return lists.filter((list) => list.listType === "want");
  if (!saleOnly) return lists;
  return lists.filter(
    (list) =>
      list.listType === "sale" &&
      list.isProfileBind &&
      (saleOnly.profiles === null ||
        saleOnly.profiles.some((a) => isSameAddress(a, list.profileAddress ?? ""))),
  );
}

export function groupLists<T extends TargetList>(
  lists: T[],
  address: string | undefined,
): { unbound: T[]; bound: { address: string; lists: T[] }[] } {
  const unbound = lists.filter((list) => !list.isProfileBind || list.profileAddress === null);
  const byProfile = Map.groupBy(
    lists.filter((list) => list.isProfileBind && list.profileAddress !== null),
    (list) => list.profileAddress!.toLowerCase(),
  );
  const bound = Array.from(byProfile, ([key, group]) => ({ address: key, lists: group }));
  return {
    unbound,
    bound: bound.toSorted(
      (a, b) =>
        Number(isSameAddress(b.address, address)) - Number(isSameAddress(a.address, address)),
    ),
  };
}

export function isListDisabled(
  list: TargetList,
  target: AddTarget,
  o: { address: string | undefined; sourceList: string | undefined },
): boolean {
  const bindable = o.sourceList !== undefined || target.objekts.some(isObjektOwned);
  return isBoundHere(list, o.address) && !bindable;
}

export function currencyChanges<T extends Pick<PublicList, "slug" | "currency">>(
  lists: readonly T[],
  selected: T | undefined,
  next: string | null,
): boolean {
  const nextCurrency = lists.find((list) => list.slug === next)?.currency ?? null;
  return nextCurrency !== (selected?.currency ?? null);
}

export function toggleUnpicked(set: ReadonlySet<string>, tokenId: string): ReadonlySet<string> {
  const next = new Set(set);
  if (!next.delete(tokenId)) next.add(tokenId);
  return next;
}

export function pickableCopies(target: AddTarget, sourceList: string | undefined): OwnedObjekt[] {
  if (sourceList !== undefined) return [];
  if (target.combined !== true) return target.objekts.filter(isObjektOwned);
  const slugs = new Set(target.objekts.map((objekt) => objekt.slug));
  return (target.copies ?? []).filter((copy) => slugs.has(copy.slug));
}

/** A copy a bound list refuses: the pickers show it and leave it out of what they send. */
export function isUntransferableCopy(copy: Pick<OwnedObjekt, "transferable">): boolean {
  return copy.transferable === false;
}

export function pickedCopyCount(
  pickable: readonly OwnedObjekt[],
  unpicked: ReadonlySet<string>,
): number {
  return pickable.filter((copy) => !unpicked.has(copy.tokenId) && !isUntransferableCopy(copy))
    .length;
}

export function previewRows(
  objekts: AddableObjekt[],
  copies: OwnedObjekt[],
): { objekt: AddableObjekt; copies: OwnedObjekt[] }[] {
  const bySlug = Map.groupBy(copies, (copy) => copy.slug);
  const seen = new Set<string>();
  return objekts.flatMap((objekt) => {
    if (seen.has(objekt.slug)) return [];
    seen.add(objekt.slug);
    const held = bySlug.get(objekt.slug) ?? [];
    return [{ objekt, copies: held.toSorted((a, b) => a.serial - b.serial) }];
  });
}

// a combined card passes one copy for all of them, so its mark is read from every copy
function showsReprint(objekt: AddableObjekt, target: AddTarget): boolean {
  if (target.combined !== true || target.copies === undefined) return isReprint(objekt);
  // a copy still to load may be an original, unless the Version filter narrowed them
  if (target.copiesPartial === true && target.oneVersion !== true) return false;
  return allReprints(target.copies.filter((copy) => copy.slug === objekt.slug));
}

export function wantVersionOffer(
  list: Pick<PublicList, "listType"> | undefined,
  objekts: readonly AddableObjekt[],
): { addedAsAny: number } | null {
  if (list?.listType !== "want" || !objekts.some(canBeReprint)) return null;
  const others = objekts.filter((objekt) => !canBeReprint(objekt));
  return { addedAsAny: new Set(others.map(({ slug }) => slug)).size };
}

export function toSource(
  list: TargetList & Pick<PublicList, "listType">,
  target: AddTarget,
  {
    address,
    sourceList,
    unpicked = new Set(),
    version = null,
  }: {
    address?: string;
    sourceList?: string;
    unpicked?: ReadonlySet<string>;
    version?: ObjektVersion | null;
  },
): { from: AddSource; dropped: number; untransferable: number } | null {
  const { objekts, combined, wantOnly } = target;
  // one of each for every copy the list should want
  const sent = wantOnly
    ? objekts.flatMap((o) => Array<AddableObjekt>(wantOnly.counts.get(o.slug) ?? 1).fill(o))
    : objekts;
  const slugs = () => ({
    from: {
      type: "collections" as const,
      slugs: sent.map((o) => o.slug),
      ...(takesVersion(list.listType, list.isProfileBind) && {
        versions: sent.map((o): ObjektVersion | null =>
          showsReprint(o, target) && canBeReprint(o) ? "reprint" : null,
        ),
      }),
      ...(list.listType === "want" &&
        version && {
          versions: sent.map((o) => (canBeReprint(o) ? version : null)),
        }),
    },
    dropped: 0,
    untransferable: 0,
  });

  if (!isBoundHere(list, address)) return slugs();
  if (sourceList !== undefined) {
    const entryIds = objekts.flatMap((o) => (o.entryId === undefined ? [] : [o.entryId]));
    if (entryIds.length === 0) return null;
    return {
      from: { type: "list", slug: sourceList, entryIds },
      dropped: objekts.length - entryIds.length,
      untransferable: 0,
    };
  }

  const pickable = pickableCopies(target, sourceList);
  const unticked = pickable.some((o) => unpicked.has(o.tokenId));
  if (
    combined === true &&
    !unticked &&
    (target.copies === undefined || (target.copiesPartial === true && target.oneVersion !== true))
  ) {
    return slugs();
  }

  const tokenIds = pickable.flatMap((o) =>
    unpicked.has(o.tokenId) || isUntransferableCopy(o) ? [] : [o.tokenId],
  );
  const untransferable = pickable.filter(
    (o) => !unpicked.has(o.tokenId) && isUntransferableCopy(o),
  ).length;
  if (tokenIds.length === 0) return null;
  const held = new Set(pickable.map((o) => o.slug));
  return {
    from: { type: "objekts", tokenIds },
    dropped:
      combined === true
        ? new Set(objekts.flatMap((o) => (held.has(o.slug) ? [] : [o.slug]))).size
        : objekts.length - pickable.length,
    untransferable,
  };
}

function withoutRepeats(from: Extract<AddSource, { type: "collections" }>): AddSource {
  const { slugs, versions } = from;
  if (!versions) return { ...from, slugs: [...new Set(slugs)] };
  const kept = new Map(slugs.map((slug, i) => [JSON.stringify([slug, versions[i]]), i]));
  const at = [...kept.values()];
  return { ...from, slugs: at.map((i) => slugs[i]!), versions: at.map((i) => versions[i]!) };
}

export function addToListInput(a: {
  slug: string;
  skipDups: boolean;
  from: AddSource;
  isSale: boolean;
  isQyop: boolean;
  price: number | null;
  note: string;
  /** the repeats in `from` say how many of each the list should want */
  topUp?: boolean;
}): z.input<typeof addToListInputSchema> {
  return {
    slug: a.slug,
    skipDups: a.skipDups,
    ...(a.topUp && { topUp: true }),
    from: a.skipDups && !a.topUp && a.from.type === "collections" ? withoutRepeats(a.from) : a.from,
    ...(a.isSale && {
      isQyop: a.isQyop,
      price: a.isQyop || !a.price ? null : a.price,
      note: a.note.trim() || null,
    }),
  };
}
