import {
  type CandidateItem,
  type CreateOfferInput,
  listedAsAny,
  OFFER_NOTE_MAX_LENGTH,
  OFFER_SIDE_LIMIT,
  TOPUP_MAX,
  type TopupPayer,
} from "@repo/api/schemas/offer";
import type { NearVerb } from "@repo/api/schemas/trade";

import type { OfferAddress } from "@/features/offers/queries";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { nearPayer } from "../near-picks";
import { blockedReason, type OfferPick, type OfferSide, toPick } from "../pick";
import { anyTop, copiesLeft, countOf, totalOf } from "../quantity";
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
    asked: false,
  };
}

export function topupValue(t: TopupState, preferred: string): TopupValue {
  return {
    on: t.on,
    amount: t.amount,
    currency: t.chosenCurrency ?? preferred,
    payer: t.payer ?? "from",
  };
}

const keepsAsked = (t: TopupState, verb: NearVerb, buying: boolean) =>
  t.asked && verb === "buy" && buying;

export function topupForNear(
  t: TopupState,
  verb: NearVerb,
  fresh: OfferPick[],
  buying: boolean,
): TopupState {
  const preset = nearPayer(verb);
  if (!preset || t.on || fresh.length === 0 || keepsAsked(t, verb, buying)) return t;
  return {
    ...t,
    on: true,
    payer: preset,
    amount: null,
    touched: false,
    near: { verb, picks: fresh },
    edited: false,
    asked: false,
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
  if (!near || t.on || keepsAsked(t, near.verb, buying)) return t;
  return {
    ...t,
    on: true,
    payer: nearPayer(near.verb) ?? t.payer,
    near,
    edited: false,
    asked: false,
  };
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

export function resolveGetAsks(
  get: readonly OfferPick[],
  items: readonly CandidateItem[],
): OfferPick[] {
  const taken = new Set(get.flatMap((pick) => (pick.objektId ? [pick.objektId] : [])));
  return get.flatMap((pick) => {
    if (pick.objektId !== null || pick.listSlug === null) return [pick];
    if (pick.flags !== null) return [pick];
    const onList = items.filter(
      (item) => item.listSlug === pick.listSlug && item.collectionSlug === pick.collectionSlug,
    );
    if (onList.some(listedAsAny)) return [pick];
    const found: OfferPick[] = [];
    for (const copy of onList) {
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
    if (found.length === 0) return [pick];
    const left = countOf(pick) - found.length;
    return left > 0 ? [...found, { ...pick, count: left }] : found;
  });
}

type Live = ReadonlyMap<string, CandidateItem>;

export function pickFlags(pick: OfferPick, live: Live) {
  const found = live.get(pick.key);
  return pick.flags ?? (found ? toPick(found).flags : null);
}

export const pickEstimated = (pick: OfferPick, live: Live) =>
  pick.serialEstimated ?? live.get(pick.key)?.serialEstimated ?? false;

export function anyAvailable(
  pick: OfferPick,
  picks: readonly OfferPick[],
  live: Live,
): number | null {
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

export function pickProblem(
  side: OfferSide,
  pick: OfferPick,
  ctx: {
    get: readonly OfferPick[];
    live: Live;
    loaded: boolean;
    nameOf: (pick: OfferPick) => string;
  },
): string | null {
  if (side === "give" && pick.objektId === null) {
    return m.offer_flag_pick_copy({ name: ctx.nameOf(pick) });
  }
  if (side === "get" && ctx.loaded && !pick.kept && !ctx.live.has(pick.key)) {
    return m.offer_flag_not_listed();
  }
  if (side === "get" && pick.objektId === null) {
    const left = anyAvailable(pick, ctx.get, ctx.live);
    if (left !== null && countOf(pick) > left) {
      return m.offer_flag_too_many({ count: formatCount(left) });
    }
  }
  return blockedReason(pickFlags(pick, ctx.live));
}

export function sendGate(d: {
  give: readonly OfferPick[];
  get: readonly OfferPick[];
  blocked: boolean;
  topup: { on: boolean; amount: number | null; currency: string };
  note: string;
  buying?: boolean;
  loading?: boolean;
}) {
  const noteLength = Array.from(d.note.trim()).length;
  const noteTooLong = noteLength > OFFER_NOTE_MAX_LENGTH;
  const empty = d.give.length + d.get.length === 0;
  const overLimit = totalOf(d.give) > OFFER_SIDE_LIMIT || totalOf(d.get) > OFFER_SIDE_LIMIT;
  const loading = d.buying === true && d.loading === true;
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
    : loading
      ? m.offer_pay_loading()
      : overLimit
        ? m.offer_refused_too_many({ max: OFFER_SIDE_LIMIT })
        : d.blocked
          ? m.offer_builder_blocked_hint()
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
      !loading &&
      !d.blocked &&
      !overLimit &&
      topupError === null &&
      !noCurrency &&
      !noteTooLong,
    disabled: empty || loading || d.blocked || overLimit || noCurrency || noteTooLong,
    ariaDisabled: topupError !== null,
  };
}
