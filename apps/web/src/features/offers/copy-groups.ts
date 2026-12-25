import {
  type CandidateItem,
  type CollectionAsk,
  OFFER_SIDE_LIMIT,
  type PartnerSet,
} from "@repo/api/schemas/offer";

import { groupAsk } from "./asking-total";
import { type OfferPick, anyKey, pickKey, toPick } from "./pick";
import { anyTop, copiesLeft, countOf, totalOf } from "./quantity";
import { picksBeside } from "./set-picks";

type Selection = ReadonlyMap<string, OfferPick>;

type LiveSets = ReadonlyMap<number, PartnerSet>;

export type CopyGroup = {
  slug: string;
  shown: CandidateItem[];
  any: CandidateItem | null;
  lists: string[];
  ratio: number | null;
  ask: CollectionAsk | null;
  asks: ReadonlyMap<string, CollectionAsk>;
};

const sendable = (item: CandidateItem) => item.transferable && !item.reserved;

const hiddenOf = (any: CandidateItem | null) =>
  any === null ? 0 : (any.hidden ?? (any.bySerial ? 0 : (any.copies ?? 0)));

const serialRank = (item: CandidateItem) => item.serial ?? Infinity;

export function groupItems(
  items: readonly CandidateItem[],
  listOrder: readonly { slug: string }[] = [],
  askOf?: (item: CandidateItem) => CollectionAsk | null,
): CopyGroup[] {
  const rank = (slug: string) => {
    const at = listOrder.findIndex((list) => list.slug === slug);
    return at === -1 ? Infinity : at;
  };
  const bySlug = new Map<string, CandidateItem[]>();
  for (const item of items) {
    const group = bySlug.get(item.collectionSlug);
    if (group) group.push(item);
    else bySlug.set(item.collectionSlug, [item]);
  }
  return [...bySlug].map(([slug, own]) => {
    const lists = [
      ...new Set(own.flatMap((item) => (item.listSlug === null ? [] : [item.listSlug]))),
    ].toSorted((a, b) => (rank(a) === rank(b) ? 0 : rank(a) < rank(b) ? -1 : 1));
    const ratio = own[0]?.ratio;
    const asks = new Map<string, CollectionAsk>();
    if (askOf) {
      for (const item of own) {
        const ask = askOf(item);
        if (ask) asks.set(pickKey(item), ask);
      }
    }
    return {
      slug,
      shown: own
        .filter((item) => item.objektId !== null)
        .toSorted((a, b) => serialRank(a) - serialRank(b)),
      any: own.find((item) => item.objektId === null) ?? null,
      lists,
      ratio: ratio !== undefined && own.every((item) => item.ratio === ratio) ? ratio : null,
      ask: groupAsk([...asks.values()]),
      asks,
    };
  });
}

const availableShown = (group: CopyGroup) => group.shown.filter(sendable);

const countOfGroup = (group: CopyGroup) => availableShown(group).length + hiddenOf(group.any);

export function anyElsewhere(group: CopyGroup, selection: Selection) {
  const slug = selection.get(anyKey(group.slug))?.listSlug ?? null;
  return slug !== null && !group.lists.includes(slug);
}

const anyHeld = (group: CopyGroup, selection: Selection) =>
  group.any && !anyElsewhere(group, selection)
    ? countOf(selection.get(anyKey(group.slug)) ?? { count: 0 })
    : 0;

// a set picked elsewhere, or gone since, can hold the token of a copy that is loose here
const looseAt = (selection: Selection, key: string) => {
  const pick = selection.get(key);
  return pick !== undefined && pick.setId === undefined;
};

function pickedOf(group: CopyGroup, selection: Selection) {
  let picked = anyHeld(group, selection);
  for (const item of group.shown) if (looseAt(selection, pickKey(item))) picked += 1;
  return picked;
}

export type TileLine =
  | { kind: "choose"; count: number }
  | { kind: "picked"; picked: number; count: number }
  | { kind: "all"; count: number }
  | { kind: "none" }
  | { kind: "cantOffer"; count: number }
  | { kind: "more"; count: number }
  | { kind: "anyAvailable"; count: number }
  | { kind: "serial"; item: CandidateItem };

export type Tile = {
  kind: "toggle" | "count" | "dialog";
  lines: TileLine[];
  mark: "check" | number | null;
  disabled: boolean;
  ratio: number | null;
  ask: CollectionAsk | null;
};

export function tileOf(group: CopyGroup, selection: Selection, room: number): Tile {
  const picked = pickedOf(group, selection);
  const full = room <= 0;
  const hidden = hiddenOf(group.any);
  const held = anyHeld(group, selection);

  if (group.shown.length === 0) {
    const count = hidden > 0 ? hidden : (group.any?.copies ?? 0);
    return {
      kind: "count",
      lines: [{ kind: "anyAvailable", count }],
      mark: held > 0 ? "check" : null,
      disabled: held === 0 && (full || count === 0),
      ratio: group.ratio,
      ask: group.ask,
    };
  }

  const single = group.shown[0]!;
  if (group.shown.length === 1 && hidden === 0 && held === 0) {
    return {
      kind: "toggle",
      lines: [{ kind: "serial", item: single }],
      mark: picked > 0 ? "check" : null,
      disabled: !sendable(single) || (picked === 0 && full),
      ratio: single.ratio ?? null,
      ask: group.asks.get(pickKey(single)) ?? null,
    };
  }

  const available = availableShown(group).length;
  const count = available + hidden;
  const lines: TileLine[] = [];
  if (picked > 0) {
    lines.push(picked >= count ? { kind: "all", count } : { kind: "picked", picked, count });
  } else if (available > 0) lines.push({ kind: "choose", count: available });
  else if (hidden > 0) lines.push({ kind: "anyAvailable", count: hidden });
  else lines.push({ kind: "none" });
  if (hidden > 0 && available > 0) lines.push({ kind: "more", count: hidden });
  const cantOffer = group.shown.length - available;
  if (cantOffer > 0) lines.push({ kind: "cantOffer", count: cantOffer });
  return {
    kind: "dialog",
    lines,
    mark: picked > 0 ? picked : null,
    disabled: picked === 0 && full,
    ratio: group.ratio,
    ask: group.ask,
  };
}

export type AnyControl =
  | { kind: "none" }
  | { kind: "count"; value: number; top: number; available: number }
  | { kind: "checkbox"; checked: boolean; disabled: boolean };

export function draftedTop(group: CopyGroup, draft: Selection, selection: Selection) {
  return group.any ? anyTop(group.any, applyGroup(selection, group, draft).values()) : 0;
}

export function anyControlOf(
  group: CopyGroup,
  draft: Selection,
  room: number,
  selection: Selection,
): AnyControl {
  const { any } = group;
  if (!any || anyElsewhere(group, selection)) return { kind: "none" };
  const value = anyHeld(group, draft);
  const free = room - totalOf(draft.values());
  const top = draftedTop(group, draft, selection);
  if (hiddenOf(any) > 0 || value > 1) {
    return {
      kind: "count",
      value,
      top: Math.max(value, Math.min(top, value + free)),
      available: top,
    };
  }
  if (availableShown(group).length >= 2 || value > 0) {
    return {
      kind: "checkbox",
      checked: value > 0,
      disabled: value === 0 && (top === 0 || free <= 0),
    };
  }
  return { kind: "none" };
}

const groupKeys = (group: CopyGroup, selection: Selection) => [
  ...group.shown.map(pickKey),
  ...(group.any && !anyElsewhere(group, selection) ? [anyKey(group.slug)] : []),
];

function settle(group: CopyGroup, draft: Selection): Map<string, OfferPick> {
  const next = new Map(draft);
  const any = group.any;
  if (
    any &&
    hiddenOf(any) === 0 &&
    countOf(next.get(anyKey(group.slug)) ?? { count: 0 }) === 1 &&
    copiesLeft(next.values(), group.slug, any.copies ?? 1) === 0
  ) {
    next.delete(anyKey(group.slug));
  }
  return next;
}

export function draftOf(group: CopyGroup, selection: Selection) {
  const keys = new Set(groupKeys(group, selection));
  return new Map([...selection].filter(([key]) => keys.has(key) && looseAt(selection, key)));
}

/** The room for the group's own picks once `draft` is confirmed. */
export function dialogRoom(
  group: CopyGroup,
  selection: Selection,
  draft: Selection = new Map(),
  live?: LiveSets,
) {
  const own = draftOf(group, selection);
  return (
    OFFER_SIDE_LIMIT + totalOf(own.values()) - totalOf(beside(selection, draft, live).values())
  );
}

/** The picks a draft leaves: a set goes when the draft adds one of its objekts. */
function beside(selection: Selection, draft: Selection, live: LiveSets | undefined): Selection {
  const more = [...draft.values()].filter((pick) => {
    const held = selection.get(pick.key);
    return held?.setId !== undefined || countOf(pick) > countOf(held ?? { count: 0 });
  });
  const left = picksBeside([...selection.values()], more, live);
  return new Map(left.map((pick) => [pick.key, pick]));
}

export function toggleAny(group: CopyGroup, draft: Selection) {
  const any = group.any;
  const next = new Map(draft);
  if (!any) return next;
  const key = anyKey(group.slug);
  if (next.has(key)) next.delete(key);
  else next.set(key, toPick(any));
  return next;
}

export function canSelectAll(group: CopyGroup, draft: Selection, room: number) {
  return (
    totalOf(draft.values()) < room &&
    availableShown(group).some((item) => !draft.has(pickKey(item)))
  );
}

export function toggleCopy(group: CopyGroup, draft: Selection, item: CandidateItem) {
  const key = pickKey(item);
  const next = new Map(draft);
  if (next.has(key)) next.delete(key);
  else next.set(key, toPick(item));
  return settle(group, next);
}

export function rowsNameLists(group: CopyGroup) {
  return (
    new Set(group.shown.flatMap((item) => (item.listSlug === null ? [] : [item.listSlug]))).size > 1
  );
}

export type Row = { checked: boolean; disabled: boolean };

export function rowOf(item: CandidateItem, draft: Selection, room: number): Row {
  const checked = draft.has(pickKey(item));
  return { checked, disabled: !sendable(item) || (!checked && totalOf(draft.values()) >= room) };
}

export function selectAll(group: CopyGroup, draft: Selection, room: number) {
  const next = new Map(draft);
  let left = room - totalOf(next.values());
  for (const item of availableShown(group)) {
    if (left <= 0) break;
    const key = pickKey(item);
    if (next.has(key)) continue;
    next.set(key, toPick(item));
    left -= 1;
  }
  return settle(group, next);
}

export function clearGroup(group: CopyGroup, draft: Selection) {
  const next = new Map(draft);
  for (const key of groupKeys(group, draft)) next.delete(key);
  return next;
}

export function applyGroup(
  selection: Selection,
  group: CopyGroup,
  draft: Selection,
  live?: LiveSets,
) {
  const keys = new Set(groupKeys(group, selection));
  const left = beside(selection, draft, live);
  const next = new Map([...left].filter(([key]) => !keys.has(key) || !looseAt(left, key)));
  for (const [key, pick] of draft) if (keys.has(key)) next.set(key, pick);
  return next;
}

export function dialogFooter(group: CopyGroup, draft: Selection, room: number) {
  const picked = pickedOf(group, draft);
  return {
    picked,
    available: countOfGroup(group),
    sideTotal: OFFER_SIDE_LIMIT - room + totalOf(draft.values()),
    full: totalOf(draft.values()) >= room,
  };
}

export type Confirm = { kind: "pick"; count: number } | { kind: "remove" } | { kind: "idle" };

export function confirmOf(group: CopyGroup, draft: Selection, selection: Selection): Confirm {
  const picked = pickedOf(group, draft);
  if (picked > 0) return { kind: "pick", count: picked };
  return pickedOf(group, selection) > 0 ? { kind: "remove" } : { kind: "idle" };
}
