import {
  type CandidateItem,
  type CreateOfferInput,
  listedAsAny,
  OFFER_NOTE_MAX_LENGTH,
  OFFER_SIDE_LIMIT,
  type OfferRefusal,
  type PartnerList,
  type PartnerSet,
  type PerList,
  TOPUP_MAX,
  type TopupPayer,
} from "@repo/api/schemas/offer";
import type { NearVerb } from "@repo/api/schemas/trade";
import type { PostTag } from "@repo/api/schemas/trade-post";

import type { OfferAddress } from "@/features/offers/queries";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { postPays } from "../card-price";
import { nearPayer } from "../near-picks";
import { anyKey, blockedReason, type OfferPick, type OfferSide, toPick } from "../pick";
import { anyTop, copiesLeft, countOf, totalOf } from "../quantity";
import {
  askedThroughSets,
  fitsReprintAsk,
  picksOfSet,
  serialHidden,
  setBroken,
} from "../set-picks";
import { itemsOnList } from "./post-items";
import type { AddedMatches, OfferPrefill } from "./types";

type Draft = {
  give: readonly OfferPick[];
  get: readonly OfferPick[];
  topup: { on: boolean; amount: number | null; currency: string; payer: TopupPayer };
  note: string;
};

export type TopupValue = Draft["topup"];

type NearTopup = NonNullable<AddedMatches["nearTopup"]>;

export type TopupState = {
  on: boolean;
  amount: number | null;
  chosenCurrency: string | null;
  payer: TopupPayer | null;
  touched: boolean;
  near: NearTopup | null;
  edited: boolean;
  asked: boolean;
};

export function initialTopup(
  prefill: OfferPrefill["topup"],
  near: NearTopup | undefined,
  asksPrice = false,
): TopupState {
  const nearNow = near ?? null;
  return {
    on: prefill !== undefined || nearNow !== null,
    amount: prefill?.amount ?? null,
    chosenCurrency: prefill?.currency ?? null,
    payer: prefill?.payer ?? (nearNow ? nearPayer(nearNow.verb) : null),
    touched: false,
    near: nearNow,
    edited: prefill !== undefined,
    asked: asksPrice,
  };
}

export function topupForNear(
  t: TopupState,
  verb: NearVerb,
  fresh: OfferPick[],
  buying: boolean,
): TopupState {
  const payer = nearPayer(verb);
  if (!payer || fresh.length === 0) return t;
  const near = { verb, picks: fresh };
  const staysPurchase = buying && verb === "buy";
  const saysWhy = t.near?.verb === "buy";
  if (t.on && t.amount !== null) return staysPurchase && !saysWhy ? { ...t, near } : t;
  if (t.on && (!buying || (staysPurchase && saysWhy))) return t;
  return {
    ...t,
    on: true,
    amount: null,
    payer,
    touched: false,
    near,
    edited: staysPurchase && t.edited,
    asked: staysPurchase && t.asked,
  };
}

export function topupWithoutNear(t: TopupState): { topup: TopupState; taken: NearTopup | null } {
  if (t.near === null || t.amount !== null) return { topup: t, taken: null };
  return {
    topup: { ...t, on: false, near: null, payer: null, edited: t.edited && t.payer !== "to" },
    taken: t.near,
  };
}

export function topupRestored(t: TopupState, near: NearTopup | null, buying: boolean): TopupState {
  return near ? topupForNear(t, near.verb, near.picks, buying) : t;
}

export function toggleTopup(t: TopupState, on: boolean): TopupState {
  return {
    ...t,
    on,
    touched: false,
    near: on ? t.near : null,
    edited: on && t.amount !== null,
    asked: false,
  };
}

export function touchTopup(t: TopupState): TopupState {
  return t.touched ? t : { ...t, touched: true };
}

export function offerInput(to: OfferAddress, d: Draft): CreateOfferInput {
  return {
    ...to,
    give: d.give.flatMap((pick) =>
      pick.objektId ? [{ collectionSlug: pick.collectionSlug, objektId: pick.objektId }] : [],
    ),
    get: d.get.flatMap((pick) =>
      Array.from({ length: countOf(pick) }, () => ({
        collectionSlug: pick.collectionSlug,
        objektId: pick.objektId ?? undefined,
        listSlug: pick.listSlug ?? undefined,
        ...(pick.setId !== undefined && { setId: pick.setId }),
      })),
    ),
    topup:
      d.topup.on && d.topup.amount !== null
        ? { amount: d.topup.amount, currency: d.topup.currency, payer: d.topup.payer }
        : undefined,
    note: d.note.trim() === "" ? undefined : d.note,
  };
}

const sameKeys = (picks: readonly OfferPick[], from: readonly OfferPick[] = []) =>
  picks.length === from.length &&
  picks.every((pick, i) => pick.key === from[i]?.key && countOf(pick) === countOf(from[i]!));

export function holdsDraft(d: Draft, prefill: OfferPrefill | undefined): boolean {
  const empty = d.give.length + d.get.length === 0;
  const topupHeld = d.topup.on && d.topup.amount !== null;
  if (empty && !topupHeld && d.note.trim() === "") return false;
  return (
    !sameKeys(d.give, prefill?.give) ||
    !sameKeys(d.get, prefill?.get) ||
    (topupHeld &&
      (d.topup.amount !== prefill?.topup?.amount ||
        d.topup.currency !== prefill.topup.currency ||
        d.topup.payer !== prefill.topup.payer)) ||
    d.note.trim() !== (prefill?.note ?? "").trim()
  );
}

type Page = { suggested?: readonly CandidateItem[]; items?: readonly CandidateItem[] };

export const asksOf = (give: readonly OfferPick[]) => give.filter((pick) => pick.objektId === null);

export function resolveAsks(
  give: readonly OfferPick[],
  pages: readonly (Page | undefined)[],
): OfferPick[] {
  const taken = new Set(give.flatMap((pick) => (pick.objektId ? [pick.objektId] : [])));
  const resolved = new Map<string, OfferPick[]>();
  for (const [i, ask] of asksOf(give).entries()) {
    const page = pages[i];
    const found: OfferPick[] = [];
    for (const copy of [...(page?.suggested ?? []), ...(page?.items ?? [])]) {
      if (found.length >= countOf(ask)) break;
      if (
        copy.collectionSlug !== ask.collectionSlug ||
        copy.objektId === null ||
        taken.has(copy.objektId) ||
        ask.skip?.includes(copy.objektId) ||
        blockedReason(copy) !== null
      ) {
        continue;
      }
      taken.add(copy.objektId);
      found.push({ ...toPick(copy), replaces: ask.key });
    }
    if (found.length > 0) resolved.set(ask.key, found);
  }
  return give.flatMap((pick) => {
    const found = resolved.get(pick.key);
    if (!found) return [pick];
    const left = countOf(pick) - found.length;
    return left > 0 ? [...found, { ...pick, count: left }] : found;
  });
}

function askedIn(ask: OfferPick, set: PartnerSet): OfferPick[] {
  const own = picksOfSet(set);
  for (const pick of own) pick.replaces = ask.key;
  const only =
    ask.setId === set.id
      ? undefined
      : own.find((pick) =>
          ask.objektId === null
            ? pick.collectionSlug === ask.collectionSlug
            : pick.objektId === ask.objektId,
        );
  if (only) only.onlyInSet = true;
  return own;
}

export function resolveGetAsks(
  get: readonly OfferPick[],
  items: readonly CandidateItem[],
  perList?: PerList,
  sets?: readonly PartnerSet[],
): OfferPick[] {
  const taken = new Set(get.flatMap((pick) => (pick.objektId ? [pick.objektId] : [])));
  return get.flatMap((held) => {
    if (held.flags !== null || held.listSlug === null) return [held];
    const onList = itemsOnList(items, perList, held.listSlug).filter(
      (item) => item.listSlug === held.listSlug && item.collectionSlug === held.collectionSlug,
    );
    const set = sets && !held.kept && !held.setGone && askedThroughSets(held, onList, sets);
    if (set) return askedIn(held, set);
    let pick = held;
    if (sets && (held.setId !== undefined || held.setGone)) {
      const { setId: _set, setGone: _gone, ...loose } = held;
      const listed = onList.some((item) =>
        held.objektId === null ? listedAsAny(item) : item.objektId === held.objektId,
      );
      pick = listed ? loose : { ...loose, setGone: true };
    }
    if (pick.objektId !== null) return [pick];
    const { askedReprint, ...anyCopy } = pick;
    if (onList.some(listedAsAny)) {
      const key = anyKey(pick.collectionSlug);
      return [askedReprint ? { ...anyCopy, key, replaces: pick.key } : pick];
    }
    const reprints = onList.filter((item) => item.reprint);
    const others = onList.filter((item) => !item.reprint);
    const found: OfferPick[] = [];
    for (const copy of askedReprint ? reprints : [...others, ...reprints]) {
      if (found.length >= countOf(pick)) break;
      if (
        copy.objektId === null ||
        taken.has(copy.objektId) ||
        pick.skip?.includes(copy.objektId) ||
        blockedReason(copy) !== null
      ) {
        continue;
      }
      taken.add(copy.objektId);
      found.push({ ...toPick(copy), replaces: pick.key });
    }
    if (found.length === 0) {
      const blocked = askedReprint && reprints.find((item) => item.objektId !== null);
      return [blocked ? { ...toPick(blocked), replaces: pick.key } : pick];
    }
    const left = countOf(pick) - found.length;
    return left > 0 ? [...found, { ...pick, count: left }] : found;
  });
}

const UNREAD = { transferable: true, reserved: false, inOpenOffer: [], copies: null };

export function settleAsks(
  picks: readonly OfferPick[],
  shown: readonly OfferPick[],
  flagsOf: (pick: OfferPick) => OfferPick["flags"],
): OfferPick[] {
  return picks.flatMap((pick) => {
    if (pick.flags !== null || pick.kept) return [pick];
    const rows = shown.filter((row) => (row.replaces ?? row.key) === pick.key);
    if (rows.length === 0) return [pick];
    return rows.flatMap(({ replaces: _replaces, ...row }) => [
      { ...row, flags: flagsOf(row) ?? UNREAD },
    ]);
  });
}

type Live = ReadonlyMap<string, CandidateItem>;

export function pickFlags(pick: OfferPick, live: Live) {
  const found = live.get(pick.key);
  return pick.flags ?? (found ? toPick(found).flags : null);
}

export const pickEstimated = (pick: OfferPick, live: Live) =>
  pick.serialEstimated ?? live.get(pick.key)?.serialEstimated ?? false;

export const pickReprint = (pick: OfferPick, live: Live) =>
  pick.reprint ?? pick.askedReprint ?? live.get(pick.key)?.reprint;

export function anyAvailable(
  pick: OfferPick,
  picks: readonly OfferPick[],
  live: Live,
): number | null {
  if (pick.setId !== undefined) return null;
  const found = live.get(pick.key);
  const copies = found?.copies ?? pick.flags?.copies;
  if (copies == null) return null;
  const item: Pick<CandidateItem, "collectionSlug" | "copies" | "bySerial" | "hidden"> = found ?? {
    collectionSlug: pick.collectionSlug,
    copies,
    bySerial: false,
  };
  const others = picks.filter((other) => other.key !== pick.key);
  const hidden = item.hidden ?? (item.bySerial ? 0 : copies);
  if (hidden === 0) return copiesLeft(others, pick.collectionSlug, copies);
  return anyTop(item, others);
}

type TheirRead = {
  items: readonly CandidateItem[];
  perList?: PerList;
  lists?: readonly Pick<PartnerList, "slug" | "name">[];
};

function goneSetReason(
  listSlug: string | null,
  collectionSlugs: readonly string[],
  their: TheirRead,
  sets: Iterable<PartnerSet>,
) {
  const asked = new Set(collectionSlugs);
  const onList = [
    ...itemsOnList(their.items, their.perList, listSlug),
    ...[...sets].flatMap((set) => set.items),
  ].some((item) => item.listSlug === listSlug && asked.has(item.collectionSlug));
  if (listSlug === null || !onList) return m.offer_flag_not_listed();
  const list = their.lists?.find(({ slug }) => slug === listSlug)?.name ?? listSlug;
  return m.offer_set_changed({ list });
}

function setProblem(
  id: number,
  listSlug: string | null,
  get: readonly OfferPick[],
  their: TheirRead,
  sets: ReadonlyMap<number, PartnerSet> = new Map(),
) {
  const set = sets.get(id);
  const picked = get.filter((pick) => pick.setId === id);
  if (!set || setBroken(picked, id, set)) {
    const slugs = picked.map((pick) => pick.collectionSlug);
    return goneSetReason(listSlug, slugs, their, sets.values());
  }
  return set.open ? null : m.offer_flag_reserved();
}

const onlyInSets = (pick: OfferPick, sets: ReadonlyMap<number, PartnerSet> = new Map()) =>
  [...sets.values()].some(
    (set) =>
      set.listSlug === pick.listSlug &&
      set.items.some((item) =>
        serialHidden(item, pick)
          ? item.collectionSlug === pick.collectionSlug && fitsReprintAsk(item, pick)
          : item.objektId === pick.objektId,
      ),
  );

export function pickProblem(
  side: OfferSide,
  pick: OfferPick,
  ctx: {
    get: readonly OfferPick[];
    live: Live;
    sets?: ReadonlyMap<number, PartnerSet>;
    their: TheirRead | undefined;
    nameOf: (pick: OfferPick) => string;
  },
): string | null {
  if (side === "give" && pick.objektId === null) {
    return m.offer_flag_pick_copy({ name: ctx.nameOf(pick) });
  }
  if (side === "get" && ctx.their && pick.setId !== undefined) {
    return setProblem(pick.setId, pick.listSlug, ctx.get, ctx.their, ctx.sets);
  }
  if (side === "get" && ctx.their && !pick.kept) {
    const item = ctx.live.get(pick.key);
    if (pick.setGone && item?.listSlug !== pick.listSlug) {
      const sets = ctx.sets?.values() ?? [];
      return goneSetReason(pick.listSlug, [pick.collectionSlug], ctx.their, sets);
    }
    if (!item) {
      return onlyInSets(pick, ctx.sets) ? m.list_set_part_of() : m.offer_flag_not_listed();
    }
  }
  if (side === "get" && pick.objektId === null) {
    const left = anyAvailable(pick, ctx.get, ctx.live);
    if (left !== null && countOf(pick) > left) {
      return m.offer_flag_too_many({ count: formatCount(left) });
    }
  }
  return blockedReason(pickFlags(pick, ctx.live));
}

export function sellerNamesNoPrice(
  d: Pick<Draft, "give" | "get" | "note"> & {
    topup: Pick<TopupValue, "on">;
    tags: readonly PostTag[] | undefined;
  },
) {
  return (
    postPays(d.tags) &&
    d.give.length > 0 &&
    d.get.length === 0 &&
    !d.topup.on &&
    d.note.trim() === ""
  );
}

/** The raw picks and top-up, not the shown ones: those also change when the lists are read again. */
export type SentDraft = {
  give: readonly OfferPick[];
  get: readonly OfferPick[];
  topup: object;
  post: string | null;
};

export const refusalOutdated = (reason: OfferRefusal | null, sent: SentDraft, now: SentDraft) =>
  reason === "below_ratio" &&
  (sent.give !== now.give ||
    sent.get !== now.get ||
    sent.topup !== now.topup ||
    sent.post !== now.post);

export function heldToRatio(d: {
  counter?: number;
  openOffer: { mine: boolean } | null;
  fix?: { meetsRatio?: boolean };
}) {
  return (
    d.counter === undefined &&
    d.openOffer?.mine !== false &&
    (d.fix === undefined || d.fix.meetsRatio === true)
  );
}

export function sendGate(d: {
  give: readonly OfferPick[];
  get: readonly OfferPick[];
  blocked: boolean;
  topup: { on: boolean; amount: number | null; currency: string };
  note: string;
  buying?: boolean;
  loading?: boolean;
  checking?: boolean;
  missing?: number;
}) {
  const missing = d.missing ?? 0;
  const noteLength = Array.from(d.note.trim()).length;
  const noteTooLong = noteLength > OFFER_NOTE_MAX_LENGTH;
  const empty = d.give.length + d.get.length === 0;
  const overLimit = totalOf(d.give) > OFFER_SIDE_LIMIT || totalOf(d.get) > OFFER_SIDE_LIMIT;
  const { on, amount, currency } = d.topup;
  const topupError = !on
    ? null
    : amount === null || amount <= 0
      ? m.offer_topup_amount_required()
      : amount > TOPUP_MAX
        ? m.offer_topup_amount_max({ max: formatCount(TOPUP_MAX) })
        : null;
  const noCurrency = on && currency === "" && topupError === null;
  const hint = empty
    ? m.offer_builder_empty_hint()
    : d.loading && d.buying
      ? m.offer_pay_loading()
      : overLimit
        ? m.offer_refused_too_many({ max: OFFER_SIDE_LIMIT })
        : d.blocked
          ? m.offer_builder_blocked_hint()
          : d.checking
            ? m.offer_builder_checking_hint()
            : noteTooLong
              ? m.offer_builder_note_hint()
              : topupError
                ? d.buying && amount === null
                  ? m.offer_pay_hint()
                  : topupError
                : m.offer_builder_expiry();
  return {
    noteLength,
    noteTooLong,
    topupError,
    hint,
    canSend:
      !empty &&
      !d.loading &&
      !d.blocked &&
      !d.checking &&
      !overLimit &&
      topupError === null &&
      !noCurrency &&
      !noteTooLong &&
      missing === 0,
    disabled:
      empty ||
      d.loading === true ||
      d.blocked ||
      d.checking === true ||
      overLimit ||
      noCurrency ||
      noteTooLong,
    ariaDisabled: topupError !== null || missing > 0,
  };
}
