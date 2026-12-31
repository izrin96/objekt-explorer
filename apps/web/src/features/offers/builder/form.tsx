import { OFFER_NOTE_MAX_LENGTH, OFFER_SIDE_LIMIT, type PartnerSet } from "@repo/api/schemas/offer";
import { askOfPicks, givenVersion } from "@repo/api/schemas/offer-ask";
import { useQuery } from "@tanstack/react-query";
import { Fragment, useEffect, useId, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SingleSelect } from "@/features/filters/single-select";
import { SendingAs } from "@/features/link/shown-as";
import {
  belowRatioOf,
  builderAskText,
  givesNothing,
  postAsksText,
} from "@/features/offers/ask-text";
import { askCaption, askingTotal, shownAsk } from "@/features/offers/asking-total";
import { EstimatedSerialNote } from "@/features/offers/estimated-serial-note";
import { itemName } from "@/features/offers/format";
import { type GetSource, sourceOf } from "@/features/offers/get-source";
import { markKept, offeredIds } from "@/features/offers/kept";
import { OfferPicker } from "@/features/offers/offer-picker";
import { OfferOnPost, OfferPostName } from "@/features/offers/offer-post-name";
import { type Collections, type OfferPick, type OfferSide, pickKey } from "@/features/offers/pick";
import {
  countOf,
  putBack,
  takeOut,
  takeOutAdded,
  takeOutAll,
  totalOf,
} from "@/features/offers/quantity";
import {
  giveWantedOptions,
  myAskCopiesOptions,
  myObjektsOptions,
  theirCandidatesOptions,
} from "@/features/offers/queries";
import { linkedReceiveOptions, offerReceiveAt } from "@/features/offers/receive-at";
import { ReceiveAtSelect } from "@/features/offers/receive-at-select";
import { offerRefusalOf, stillRefused } from "@/features/offers/refusal";
import { sendablePicks, withoutLooseInAddedSets, withWholeSets } from "@/features/offers/set-picks";
import { partnerSetLabel } from "@/features/offers/set-view";
import { useCurrency } from "@/features/settings/use-currency";
import { currentUserOptions } from "@/features/user/queries";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { type NearGroup, nearBesideSets, nearPicksOf, withNear } from "../near-picks";
import {
  asksOf,
  heldToRatio,
  holdsDraft as holdsDraftOf,
  initialTopup,
  offerInput,
  anyAvailable,
  pickEstimated,
  pickReprint,
  pickFlags,
  pickProblem,
  resolveAsks,
  resolveGetAsks,
  sellerNamesNoPrice,
  sendGate,
  settleAsks,
  toggleTopup,
  topupForNear,
  topupRestored,
  topupWithoutNear,
  touchTopup,
  type TopupState,
} from "./draft";
import { emptySideText, leftOutText, sameMoneyText } from "./fix-text";
import { giveChips, namedGive } from "./give-chips";
import { BuilderBody } from "./layout";
import { addedKeys, matchesLine } from "./matches";
import { MatchesLine, NearLine } from "./matches-line";
import {
  askPrice,
  canTakeTotal,
  currencyStart,
  isPurchase,
  editAmount,
  editCurrency,
  fillOf,
  heldTopup,
  moneyView,
  namePrice,
  payerStartOf,
  payHint,
  pickPayer,
  postChanged,
  takeTotal,
} from "./money";
import { NeutralLine } from "./neutral-line";
import { OpenOfferLine } from "./open-offer";
import { openOfferToName } from "./open-offer-text";
import { Pay } from "./pay";
import {
  askedKeys,
  askedOf,
  chosenPostOf,
  giveMarks,
  giveMatch,
  giveRule,
  heldPostOf,
  markLevel,
  mayLeaveEmpty,
  offerOnOf,
  openPostOf,
  postChoicesOf,
  postKeyOf,
  postProblem,
  startWantOf,
  wantPostLineOf,
} from "./post-choice";
import { holdsLoose, itemsOnList, liveWithOffered, pickOnPost } from "./post-items";
import { PostSays } from "./post-says";
import { BuilderRefused, SendError } from "./refused";
import { SideColumn } from "./side-column";
import { Topup } from "./topup";
import type { AddedMatches, OfferRequest } from "./types";
import { useHeldAsk } from "./use-held-ask";
import { useLiveText } from "./use-live-text";
import { useSendOffer } from "./use-send-offer";

export function BuilderForm({
  request,
  onDraft,
  onBuying,
  onSent,
  onLeave,
  region,
  added,
}: {
  request: OfferRequest;
  onDraft: (holds: (() => boolean) | null) => void;
  onBuying: (buying: boolean) => void;
  onSent: (conversationId: number, ready: Promise<unknown>) => void;
  onLeave: () => void;
  region?: HTMLElement | null;
  added?: AddedMatches;
}) {
  const { to, name, prefill, fix } = request;
  const answering = request.counter !== undefined || fix?.answers === true;
  const { currency: preferred, codes, rates, formatConverted } = useCurrency();

  const [give, setGive] = useState<OfferPick[]>(prefill?.give ?? []);
  const [get, setGet] = useState<OfferPick[]>(prefill?.get ?? []);
  const [seen, setSeen] = useState<Collections>(prefill?.collections ?? {});
  const [seenSets, setSeenSets] = useState<ReadonlyMap<number, PartnerSet>>(
    () => new Map(prefill?.sets?.map((set) => [set.id, set])),
  );
  const [topup, setTopup] = useState(() =>
    initialTopup(prefill?.topup, added?.nearTopup, prefill?.asksPrice),
  );
  const [note, setNote] = useState(prefill?.note ?? "");
  const [receiveAt, setReceiveAt] = useState<string | null>(prefill?.receiveAt ?? null);
  const [picking, setPicking] = useState<OfferSide | null>(null);
  const [nearLeft, setNearLeft] = useState<NearGroup[]>(added?.near ?? []);
  const [nearKeys, setNearKeys] = useState(added?.nearKeys ?? { give: [], get: [] });
  const [removed, setRemoved] = useState<{
    give: OfferPick[];
    get: OfferPick[];
    topupNear: TopupState["near"];
  } | null>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const noteId = useId();
  const counterId = useId();
  const amountRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const hintId = useId();
  const openOfferId = useId();
  const noPriceId = useId();
  const belowRatioId = useId();
  const nothingId = useId();

  const stacked = !useMediaQuery("(width >= 48rem)");
  const me = useQuery(currentUserOptions);
  const receiveOptions = linkedReceiveOptions(me.data?.profiles ?? [], me.data?.defaultAddress);
  const theirs = useQuery(theirCandidatesOptions(to));
  const rules = theirs.data?.partnerRules;
  const source: GetSource | undefined = theirs.isPending ? undefined : sourceOf(theirs.data ?? {});
  const onePost = rules?.onePost === true;
  const wantLists = theirs.data?.wantLists ?? [];
  const choices = onePost
    ? postChoicesOf(theirs.data ?? {}, {
        lists: source === "lists",
        buy: !answering,
      })
    : [];
  const openPost = openPostOf(choices, {
    startPost: request.startPost,
    matchesPostId: request.matches?.postId,
    addedPostId: added?.postId,
    startList: request.startList,
    matchesPost: request.matches?.post,
    addedPost: added?.postSlug ?? added?.wantSlug,
    lead: "target" in to && to.target.kind === "list" ? to.target.slug : undefined,
    get: prefill?.get,
  });
  const [chosenPost, setChosenPost] = useState<string | undefined>(undefined);
  const postKey = onePost ? chosenPostOf(choices, chosenPost, openPost) : null;
  const chosen = choices.find((post) => postKeyOf(post) === postKey) ?? null;
  const postSlug = chosen?.slug ?? null;
  const postName = chosen?.name ?? null;
  const onBuyPost = chosen?.buy === true;
  const theirItems = theirs.data?.items ?? [];
  const onPost = itemsOnList(theirItems, theirs.data?.perList, postSlug);
  const offered = offeredIds(prefill?.get);
  const theirFlags = liveWithOffered(theirItems, onPost, offered);
  const collections: Collections = {
    ...theirs.data?.collections,
    ...seen,
  };
  const theirSets = theirs.data && (theirs.data.sets ?? []);
  const liveSets = new Map(theirSets?.map((set) => [set.id, set]));
  const knownSets = new Map([...seenSets, ...liveSets]);
  const keepSets = (more: readonly PartnerSet[] = []) =>
    setSeenSets(
      (current) =>
        new Map([...current, ...more.map((set) => [set.id, set] as const), ...knownSets]),
    );
  const postSets = (theirSets ?? []).filter((set) => set.listSlug === postSlug);
  const unflagged = give
    .flatMap((pick) => (pick.objektId !== null && pick.flags === null ? [pick.objektId] : []))
    .toSorted();
  const ownCheck = useQuery(myObjektsOptions(to, unflagged));
  const myFlags = new Map((ownCheck.data?.items ?? []).map((item) => [pickKey(item), item]));
  const flagsOf = (pick: OfferPick) => pickFlags(pick, theirFlags) ?? pickFlags(pick, myFlags);
  const estimatedOf = (pick: OfferPick) => pickEstimated(pick, theirFlags);
  const reprintOf = (pick: OfferPick) => pickReprint(pick, theirFlags);

  const asks = asksOf(give);
  const askSlugs = [...new Set(asks.map((pick) => pick.collectionSlug))].toSorted();
  const askCopies = useQuery(myAskCopiesOptions(to, askSlugs));
  const loadingAsks = new Set(
    asks.length > 0 && askCopies.isPending ? asks.map((pick) => pick.key) : [],
  );
  const giveShown = resolveAsks(
    give,
    asks.map(() => askCopies.data),
  );

  const getShown = resolveGetAsks(get, theirItems, theirs.data?.perList, theirSets).map((pick) =>
    pickOnPost(markKept(pick, offered), theirFlags, postSlug),
  );
  const loadingGet = new Set(
    theirs.isPending
      ? get
          .filter(
            (pick) =>
              pick.listSlug !== null &&
              (pick.objektId === null || (pick.setId !== undefined && pick.flags === null)),
          )
          .map((p) => p.key)
      : [],
  );

  const postReason = (pick: OfferPick) => {
    return postProblem(pick, choices.length > 0, postSlug, theirFlags) === "other_post"
      ? m.offer_flag_not_on_post({ list: postName ?? postSlug! })
      : null;
  };
  const newAsk = getShown.some((pick) => !pick.kept);
  const startWant = startWantOf(wantLists, {
    matchesPost: request.matches?.post,
    addedWant: added?.wantSlug,
    target: "target" in to && to.target.kind === "list" ? to.target.slug : undefined,
  });
  const offerOn = offerOnOf({
    postKey,
    posts: choices,
    startWant,
    newAsk,
    counter: answering,
  });
  const heldPost = heldPostOf(theirs.data?.posts, offerOn.input);
  const heldOpen = offerOn.gives === "every" ? undefined : heldPost?.openToOffers;
  const gives = giveRule(rules, offerOn.gives, heldOpen);
  const offerGives = offerOn.gives;
  const leaveEmpty = theirs.data ? mayLeaveEmpty(heldPost, gives) : { give: false, get: false };
  const openOffer = openOfferToName(theirs.data?.openOffer, request.counter !== undefined);
  const giveMatched = giveMatch(
    offerGives,
    gives,
    typeof offerGives === "object" && offerGives.buy
      ? (chosen?.name ?? wantLists.find((list) => list.slug === offerGives.want)?.name)
      : (postName ?? postSlug),
  );
  const level = markLevel(gives, offerOn.gives, heldOpen);
  const asked =
    fix?.asked ?? askedOf(request.counter === undefined ? [] : (request.prefill?.give ?? []));
  const answers = askedKeys(giveShown, asked);
  const markable = giveShown
    .flatMap((pick) => (pick.objektId !== null && !answers.has(pick.key) ? [pick.objektId] : []))
    .toSorted();
  const wantedOn =
    level === null || offerOn.gives === "none"
      ? null
      : offerOn.gives === "every"
        ? ("closed" as const)
        : { wantList: offerOn.gives.want };
  const wantedRead = useQuery(giveWantedOptions(to, markable, wantedOn));
  const marks = giveMarks(giveShown, {
    level,
    wanted:
      offerOn.gives === "none"
        ? "none"
        : markable.length === 0
          ? new Set<string>()
          : wantedRead.data?.ids,
    wantCounts: wantedRead.data?.wantCounts,
    asked,
  });
  const buyList =
    !onePost && offerOn.input.wantList !== undefined
      ? wantLists.find((list) => list.slug === offerOn.input.wantList)
      : undefined;
  const headerPost =
    chosen ??
    (buyList && {
      name: heldPost?.name ?? buyList.name,
      tags: heldPost?.tags,
      text: heldPost?.text,
    });
  const giveWarning = (pick: OfferPick) => {
    const mark = marks.get(pick.key);
    if (mark === "warn") return m.offer_flag_not_wanted();
    return typeof mark === "object"
      ? m.offer_flag_wants_count({ count: formatCount(mark.count) })
      : null;
  };
  const reasonOf = (side: OfferSide, pick: OfferPick) =>
    (side === "get" ? postReason(pick) : null) ??
    (side === "give" && marks.get(pick.key) === "refuse" ? m.offer_flag_not_wanted() : null) ??
    pickProblem(side, pick, {
      get: getShown,
      live: side === "give" ? myFlags : theirFlags,
      sets: liveSets,
      their: theirs.data,
      nameOf: (p) => itemName(p, collections),
    });

  const salePrices =
    postSlug !== null && !onBuyPost ? theirs.data?.salePrices?.[postSlug] : undefined;
  const sendableGet = (pick: OfferPick) => reasonOf("get", pick) === null;
  const priceOf = (pick: OfferPick) => {
    const ask = shownAsk(salePrices, pick, sendableGet);
    return ask && salePrices ? askCaption(ask, salePrices.currency) : null;
  };
  const askSets = Object.fromEntries(postSets.map((set) => [set.id, set]));
  const total = askingTotal(getShown, salePrices, sendableGet, askSets);
  const ableGet = sendablePicks(getShown, sendableGet);
  const sendableCopies = totalOf(ableGet);
  const fill = fillOf(total, sendableCopies, codes);
  const saleCurrency = salePrices?.currency ?? null;
  const start = currencyStart(saleCurrency, codes, rates, preferred);
  const onSale = theirs.data ? chosen?.type === "sale" : request.onSale === true;
  const buysWith = (gives: readonly OfferPick[]) =>
    isPurchase({ onSale, gives: gives.length, answering, fix });
  const buying = buysWith(give);
  const topupNow = moneyView(topup, {
    buying,
    fill,
    start,
    payerStart: payerStartOf({
      gives: offerOn.gives,
      give: give.length,
      get: get.length,
    }),
  });
  const moneyLoading = theirs.isPending || topupNow.loading;
  const totalLine = total
    ? {
        total,
        converted: formatConverted(total.amount, total.currency),
        canTake: canTakeTotal(fill, topupNow),
        onTake: () => {
          if (!fill) return;
          flushSync(() => setTopup(takeTotal(topup, topupNow, fill)));
          amountRef.current?.focus();
        },
      }
    : null;

  const sendable = {
    give: giveShown.filter((pick) => reasonOf("give", pick) === null),
    get: ableGet,
  };
  const askPicks = (side: OfferSide) =>
    sendable[side].map((pick) => ({
      ...pick,
      count: countOf(pick),
      version: givenVersion(pick),
      asked: answers.has(pick.key),
    }));
  const wantsAsked = wantedOn !== null && wantedOn !== "closed" && markable.length > 0;
  const wants = !wantsAsked
    ? null
    : wantedRead.data
      ? (wantedRead.data.wantRatios ?? null)
      : ("unknown" as const);
  const wantsLoading = wantsAsked && wantedRead.isLoading && wantedRead.failureCount === 0;
  const heldWants = useHeldAsk(wants, postKey, wantsLoading);
  const chips = giveChips(
    giveShown,
    chosen?.type !== "have" || heldWants === "unknown" ? null : heldWants,
    answers,
  );
  const asksRatio =
    chosen?.type === "have" && request.counter === undefined && (newAsk || !answering);
  const postRatio = asksRatio ? (chosen.ratio ?? null) : null;
  const named = postRatio && namedGive(sendable.give, chips);
  const ask = asksRatio
    ? askOfPicks({
        get: askPicks("get"),
        give: askPicks("give"),
        asks: { kind: "have", sets: askSets, ratio: postRatio },
        wants,
      })
    : null;
  const held = heldToRatio({ counter: request.counter, openOffer, fix });
  const heldRatio = held && chosen?.type === "have" ? chosen.ratio : undefined;
  const belowRatioWith = (money: typeof topupNow | null) =>
    held ? belowRatioOf(ask, postRatio, { get: ableGet, topup: money }) : null;
  const belowRatio = useHeldAsk(
    belowRatioWith(topupNow),
    postKey,
    wantsLoading,
    (a, b) => a?.line === b?.line,
  );
  const askLines = useHeldAsk(
    builderAskText(ask, {
      topup: topupNow,
      picks: { give: totalOf(sendable.give), get: totalOf(sendable.get) },
      named: named && { name: itemName(named.pick, collections), ratio: named.ratio },
      below: belowRatio !== null,
    }),
    postKey,
    wantsLoading,
    (a, b) => a.give === b.give && a.get === b.get,
  );
  const paidRatioLine = belowRatio ? undefined : belowRatioWith(null)?.line;

  useEffect(() => {
    onBuying(buying);
  }, [onBuying, buying]);

  const gate = sendGate({
    give: giveShown,
    get: getShown,
    blocked:
      giveShown.some((pick) => !loadingAsks.has(pick.key) && reasonOf("give", pick) !== null) ||
      getShown.some((pick) => reasonOf("get", pick) !== null),
    checking: loadingGet.size > 0 || loadingAsks.size > 0,
    topup: topupNow,
    note,
    buying,
    loading: theirs.isPending ? give.length === 0 && !answering : buying && topupNow.loading,
    missing: belowRatio?.missing,
  });
  const { noteLength, noteTooLong, topupError } = gate;
  const priceDraft = { give: giveShown, get: getShown, topup: topupNow, tags: heldPost?.tags };
  const noPrice = sellerNamesNoPrice({ ...priceDraft, note });
  const noteHidesPriceHint = !noPrice && sellerNamesNoPrice({ ...priceDraft, note: "" });

  const { give: addedGive, get: addedGet } = addedKeys(added, nearKeys);
  const names = (picks: readonly OfferPick[]) =>
    joinList(picks.map((pick) => itemName(pick, collections)));
  const nearShown = nearBesideSets(nearLeft, get);
  const addNear = (group: NearGroup) => {
    const { picks, added: fresh } = withNear(
      group.side === "give" ? give : get,
      group,
      OFFER_SIDE_LIMIT,
    );
    flushSync(() => {
      (group.side === "give" ? setGive : setGet)(picks);
      setNearKeys((keys) => ({
        ...keys,
        [group.side]: [...keys[group.side], ...fresh.map((pick) => pick.key)],
      }));
      setNearLeft((groups) => groups.filter((g) => g.side !== group.side || g.verb !== group.verb));
      if (group.sets) keepSets(group.sets);
      setTopup(topupForNear(topup, group.verb, fresh, buying));
    });
    (removeRef.current ?? undoRef.current)?.focus();
  };
  const topupReason = topup.near
    ? (topup.near.verb === "sell" ? m.offer_topup_near_sell : m.offer_topup_near_buy)({
        name,
        objekts: names(topup.near.picks),
      })
    : undefined;
  const addedPostName =
    theirs.data?.posts?.find((post) => post.postId === added?.postId)?.name ?? added?.postName;
  const line = matchesLine({
    added: added && { ...added, postName: addedPostName ?? null },
    nearKeys,
    give,
    get,
    removed,
  });
  const removeMatches = () => {
    const gave = takeOutAdded(give, addedGive);
    const got = takeOutAdded(get, withWholeSets(get, addedGet));
    const { topup: next, taken } = topupWithoutNear(topup);
    flushSync(() => {
      setGive(gave.left);
      setGet(got.left);
      setRemoved({ give: gave.taken, get: got.taken, topupNear: taken });
      setTopup(next);
    });
    undoRef.current?.focus();
  };
  const undoRemove = () => {
    if (!removed) return;
    const given = putBack(give, removed.give);
    flushSync(() => {
      setGive(given);
      setGet((current) => putBack(current, removed.get));
      setTopup(topupRestored(topup, removed.topupNear, buysWith(given)));
      setRemoved(null);
    });
    removeRef.current?.focus();
  };
  const {
    sending,
    busy,
    send: sendOffer,
    sendRef,
    error,
    refused,
    refusedBy,
    clearFailure,
  } = useSendOffer({
    onSent,
    fixing: fix !== undefined,
    give: giveShown,
    get: getShown,
    estimatedOf,
    reprintOf,
    collections,
    draft: { give, get, topup, post: postKey },
    onSetPartial: () => {
      keepSets();
      setGet((current) => settleAsks(current, getShown, flagsOf));
    },
  });

  const holdsDraft =
    !sending && holdsDraftOf({ give, get, topup: heldTopup(topup, topupNow), note }, prefill);

  useEffect(() => {
    onDraft(() => holdsDraft);
    return () => onDraft(null);
  }, [onDraft, holdsDraft]);

  const send = () => {
    if (topupError !== null) {
      flushSync(() => setTopup(touchTopup));
      amountRef.current?.focus();
      return;
    }
    if (!gate.canSend) return;
    clearFailure();
    sendOffer({
      ...offerInput(to, { give: giveShown, get: getShown, topup: topupNow, note }),
      counters: request.counter,
      fixes: fix?.id,
      ...offerOn.input,
      receiveAt: offerReceiveAt(receiveOptions, receiveAt),
    });
  };

  const sides = { give: [give, setGive], get: [get, setGet] } as const;
  const ruleLine = (side: OfferSide) => {
    if (side === "give") {
      if (gives === "all") return m.offer_rule_wanted_only({ name });
      if (gives === "none") {
        return m.offer_rule_wanted_none({ name, post: postName ?? postSlug! });
      }
      if (giveMatched.keep === "post" && giveMatched.locked) {
        return m.offer_rule_wanted_post({ name, post: giveMatched.post });
      }
      return [...marks.values()].includes("warn") ? m.offer_rule_open_warn({ name }) : null;
    }
    if (onBuyPost) {
      const inputs = { name, post: postName ?? postSlug! };
      switch (wantPostLineOf(chosen?.tags)) {
        case "buying":
          return m.offer_rule_buy_post_pays(inputs);
        case "swaps":
          return m.offer_rule_buy_post_swaps(inputs);
        case "swaps_or_buying":
          return m.offer_rule_buy_post_swaps_or_pays(inputs);
        case "untagged":
          return m.offer_rule_buy_post(inputs);
      }
    }
    if (source === "none") {
      return heldPost?.tags?.includes("wtt")
        ? m.offer_rule_asks_closed_swaps({ name })
        : m.offer_rule_asks_closed({ name });
    }
    return null;
  };
  const shown = { give: giveShown, get: getShown };
  const closePicker = (apply?: () => void) => {
    flushSync(() => {
      apply?.();
      setPicking(null);
    });
    // looked up now: an empty side's box may have become a tile
    document.querySelector<HTMLElement>(`[data-add-spot="${picking}"]`)?.focus();
  };
  const moneyFields = {
    amountRef,
    amount: topupNow.amount,
    onAmount: (next: number | null) => setTopup((t) => editAmount(t, topupNow, next)),
    currency: topupNow.currency,
    onCurrency: (code: string) => setTopup((t) => editCurrency(t, topupNow, code)),
    error: topup.touched ? topupError : null,
    note: sameMoneyText(fix, prefill?.topup, topupNow),
  };

  const leftOut = fix ? leftOutText(fix.leftOut, collections) : null;
  const emptyInFix = (side: OfferSide) =>
    fix &&
    (moneyLoading
      ? null
      : emptySideText(
          side,
          { give: giveShown.length, get: getShown.length, topup: topupNow },
          fix.had,
        ));
  const nothingGiven =
    theirs.data !== undefined &&
    !emptyInFix("give") &&
    givesNothing({
      picks: { get: totalOf(getShown), give: totalOf(giveShown) },
      topup: topupNow,
      buying,
      heldRatio: heldRatio !== undefined,
    });
  const live = useLiveText(
    {
      get: totalOf(getShown),
      give: totalOf(giveShown),
      needs: belowRatio?.line ?? gate.hint,
    },
    theirs.isPending || loadingAsks.size > 0 || wantsLoading || sending,
  );

  const upFront = offerRefusalOf(theirs.error);
  if (upFront) {
    return <BuilderRefused refusal={upFront} status={region !== undefined} onLeave={onLeave} />;
  }

  const matchesPortal =
    region && (line || nearShown.length > 0)
      ? createPortal(
          <div className="flex flex-col gap-2">
            {line ? (
              <MatchesLine
                added={line.added}
                nearNames={line.nearPicks.length > 0 ? names(line.nearPicks) : null}
                taken={line.taken}
                takenNames={line.takenNear ? names(line.takenNear) : null}
                onRemove={removeMatches}
                onUndo={undoRemove}
                removeRef={removeRef}
                undoRef={undoRef}
              />
            ) : null}
            {nearShown
              .filter((group) => !(onBuyPost && group.side === "get"))
              .map((group) => (
                <NearLine
                  key={`${group.side}:${group.verb}`}
                  group={group}
                  names={names(nearPicksOf(group))}
                  onAdd={() => addNear(group)}
                />
              ))}
          </div>,
          region,
        )
      : null;

  const pay = buying ? (
    <Pay
      {...moneyFields}
      name={name}
      reason={topup.near?.verb === "buy" ? topupReason : undefined}
      loading={moneyLoading}
      asked={topupNow.asked}
      onAsk={() => setTopup(askPrice)}
      onName={() => setTopup(namePrice)}
      sendableCopies={sendableCopies}
      saleCurrency={saleCurrency}
      hint={theirs.isError ? "plain" : payHint(total, sendableCopies, fill, saleCurrency, start)}
      total={totalLine}
    />
  ) : null;

  return (
    <>
      {matchesPortal}
      <p role="status" className="sr-only">
        {live}
      </p>
      <BuilderBody
        status={region !== undefined}
        sides={
          <>
            {headerPost ? (
              <div className="flex min-w-0 flex-col gap-1.5">
                {choices.length > 1 && postKey !== null && openPost !== undefined ? (
                  <div className="flex">
                    <SingleSelect
                      label={m.offer_post_label()}
                      className="max-w-full"
                      options={choices.map((post) => ({
                        value: postKeyOf(post),
                        label: <OfferPostName post={post} number={post.number} />,
                        text: post.name,
                        closedLabel: <OfferPostName post={post} />,
                      }))}
                      value={postKey}
                      defaultValue={openPost}
                      showValue
                      onChange={(post) => {
                        setChosenPost(post);
                        // The select also fires when the post already chosen is picked again.
                        if (post !== postKey) setTopup((t) => postChanged(t, topupNow));
                      }}
                    />
                  </div>
                ) : (
                  <p>
                    <OfferOnPost post={headerPost} className="text-muted-foreground text-sm" />
                  </p>
                )}
                {heldRatio ? (
                  <p className="text-sm text-pretty">{postAsksText(heldRatio)}</p>
                ) : null}
                {headerPost.text ? (
                  <PostSays key={postKey ?? headerPost.name} text={headerPost.text} />
                ) : null}
              </div>
            ) : null}
            {leftOut ? <NeutralLine>{leftOut}</NeutralLine> : null}
            <div className="grid min-w-0 gap-6 md:grid-cols-2">
              {(["get", "give"] as const).map((side) => {
                const [picks, setPicks] = sides[side];
                return (
                  <Fragment key={side}>
                    <SideColumn
                      side={side}
                      name={name}
                      picks={shown[side]}
                      collections={collections}
                      flagsOf={flagsOf}
                      anyLeft={(pick) =>
                        side === "get" ? anyAvailable(pick, getShown, theirFlags) : null
                      }
                      estimatedOf={estimatedOf}
                      reprintOf={reprintOf}
                      reasonOf={(pick) => reasonOf(side, pick)}
                      warnOf={side === "give" ? giveWarning : undefined}
                      sets={side === "get" ? knownSets : undefined}
                      setLabelOf={(set) =>
                        partnerSetLabel(set, theirs.data?.salePrices?.[set.listSlug])
                      }
                      refused={stillRefused(refused, refusedBy, shown[side])}
                      refusedLabel={
                        refusedBy === "not_wanted"
                          ? m.offer_flag_not_wanted()
                          : refusedBy === "other_post" && postSlug !== null
                            ? m.offer_flag_not_on_post({ list: postName ?? postSlug })
                            : null
                      }
                      rule={ruleLine(side)}
                      post={side === "get" && onePost ? postName : null}
                      closed={side === "get" ? source === "none" || onBuyPost : gives === "none"}
                      leaveEmpty={leaveEmpty[side]}
                      emptyInFix={emptyInFix(side)}
                      loading={side === "give" ? loadingAsks : loadingGet}
                      source={source}
                      onAdd={() => setPicking(side)}
                      onRemove={(pick) => setPicks(takeOut(picks, pick))}
                      onRemoveMany={(rows) => setPicks(takeOutAll(picks, rows))}
                      priceOf={side === "get" && salePrices ? priceOf : undefined}
                      total={side === "get" && !buying ? totalLine : null}
                      askLine={askLines?.[side]}
                      giveRatios={side === "give" ? chips : undefined}
                    />
                    {side === "get" && stacked ? pay : null}
                  </Fragment>
                );
              })}
            </div>
            {[...giveShown, ...getShown].some(
              (pick) => pick.objektId !== null && pick.serial !== null && estimatedOf(pick),
            ) ? (
              <EstimatedSerialNote />
            ) : null}
          </>
        }
        details={
          <div className="flex min-w-0 flex-col gap-5">
            {buying ? (
              stacked ? null : (
                pay
              )
            ) : (
              <Topup
                {...moneyFields}
                on={topupNow.on}
                onToggle={(on) => setTopup((t) => toggleTopup(t, on))}
                payer={topupNow.payer}
                onPayer={(p) => setTopup((t) => pickPayer(t, p))}
                reason={topupReason}
                name={name}
              />
            )}

            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor={noteId}>{m.offer_note_label()}</Label>
              <Textarea
                id={noteId}
                value={note}
                rows={2}
                aria-invalid={noteTooLong || undefined}
                aria-describedby={counterId}
                onChange={(event) => setNote(event.target.value)}
                placeholder={m.offer_note_placeholder()}
              />
              <p
                id={counterId}
                className={cn(
                  "self-end text-xs tabular-nums",
                  noteTooLong ? "text-destructive-foreground" : "text-muted-foreground",
                )}
              >
                {m.chat_counter({
                  count: formatCount(noteLength),
                  max: formatCount(OFFER_NOTE_MAX_LENGTH),
                })}
              </p>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 empty:hidden">
              <SendingAs />
              <ReceiveAtSelect
                options={receiveOptions}
                chosen={receiveAt}
                onChange={setReceiveAt}
              />
            </div>

            {openOffer ? <OpenOfferLine id={openOfferId} offer={openOffer} name={name} /> : null}

            <SendError id={errorId} error={error} />

            {/* keeps the line's height on a phone: a shorter page would move the field while typing */}
            {noteHidesPriceHint || paidRatioLine ? (
              <p aria-hidden className="invisible -mt-3 text-sm text-pretty lg:hidden">
                {paidRatioLine ?? m.offer_no_price_hint()}
              </p>
            ) : null}
          </div>
        }
        hint={
          <>
            {noPrice ? (
              <p id={noPriceId} className="text-sm text-pretty">
                {m.offer_no_price_hint()}
              </p>
            ) : null}
            {belowRatio ? (
              <p id={belowRatioId} className="text-sm text-pretty">
                {belowRatio.line}
              </p>
            ) : null}
            {nothingGiven ? (
              <p id={nothingId} className="text-sm text-pretty">
                {m.offer_give_nothing_hint()}
              </p>
            ) : null}
            <p id={hintId} className="text-muted-foreground text-xs text-pretty">
              {gate.hint}
            </p>
          </>
        }
        cancel={
          <Button variant="outline" onClick={onLeave}>
            {m.common_modal_cancel()}
          </Button>
        }
        send={
          <Button
            ref={sendRef}
            disabled={gate.disabled}
            aria-disabled={gate.ariaDisabled || undefined}
            className="flex-1 aria-disabled:opacity-64"
            loading={busy}
            aria-describedby={[
              noPrice && noPriceId,
              belowRatio && belowRatioId,
              nothingGiven && nothingId,
              hintId,
              openOffer && openOfferId,
              error && errorId,
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={send}
          >
            {request.counter ? m.offer_send_counter() : m.offer_send()}
          </Button>
        }
        picker={
          picking ? (
            <OfferPicker
              open
              onOpenChange={(next) => {
                if (!next) closePicker();
              }}
              side={picking}
              to={to}
              name={name}
              source={source ?? "lists"}
              theirLists={theirs.data?.lists ?? []}
              startList={request.startList}
              rules={{
                give: giveMatched,
                ...(onePost &&
                  postSlug !== null && {
                    post: {
                      slug: postSlug,
                      name: postName ?? postSlug,
                      prices: salePrices,
                      ...(postSets.length > 0 && {
                        sets: { all: postSets, collections },
                      }),
                    },
                  }),
              }}
              picked={shown[picking]}
              live={theirSets && liveSets}
              onDone={(picks, found) => {
                const kept =
                  picking === "get"
                    ? withoutLooseInAddedSets(picks, getShown, liveSets.values(), (pick) =>
                        holdsLoose(theirItems, theirs.data?.perList, pick),
                      )
                    : picks;
                closePicker(() => {
                  sides[picking][1](kept.map(({ replaces: _r, ...pick }) => pick));
                  setSeen((current) => ({ ...current, ...found }));
                  if (knownSets.size > 0) keepSets();
                });
              }}
            />
          ) : null
        }
      />
    </>
  );
}
