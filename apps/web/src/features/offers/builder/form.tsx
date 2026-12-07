import { OFFER_NOTE_MAX_LENGTH, OFFER_SIDE_LIMIT } from "@repo/api/schemas/offer";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SingleSelect } from "@/features/filters/single-select";
import { SendingAs } from "@/features/link/shown-as";
import { listOption } from "@/features/list/list-option";
import {
  askCaption,
  askingTotal,
  canOfferTotal,
  shownAsk,
  topupFromTotal,
  totalTopupCode,
} from "@/features/offers/asking-total";
import { EstimatedSerialNote } from "@/features/offers/estimated-serial-note";
import { itemName } from "@/features/offers/format";
import { type GetSource, sourceOf } from "@/features/offers/get-source";
import { OfferPicker } from "@/features/offers/offer-picker";
import { type Collections, type OfferPick, type OfferSide, pickKey } from "@/features/offers/pick";
import { putBack, takeOut, takeOutAdded, takeOutAll } from "@/features/offers/quantity";
import {
  giveWantedOptions,
  myAskCopiesOptions,
  myObjektsOptions,
  theirCandidatesOptions,
} from "@/features/offers/queries";
import { offerRefusalOf } from "@/features/offers/refusal";
import { useCurrency } from "@/features/settings/use-currency";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { type NearGroup, withNear } from "../near-picks";
import {
  asksOf,
  holdsDraft as holdsDraftOf,
  initialTopup,
  offerInput,
  anyAvailable,
  pickEstimated,
  pickFlags,
  pickProblem,
  resolveAsks,
  resolveGetAsks,
  sendGate,
  toggleTopup,
  topupForNear,
  topupRestored,
  topupValue,
  topupWithoutNear,
  touchTopup,
  type TopupState,
} from "./draft";
import { BuilderBody } from "./layout";
import { addedKeys, matchesLine } from "./matches";
import { MatchesLine, NearLine } from "./matches-line";
import {
  chosenPostOf,
  giveMarks,
  giveRule,
  heldPostOf,
  markLevel,
  offerOnOf,
  openPostOf,
  postChoicesOf,
  postKeyOf,
  postProblem,
  startWantOf,
} from "./post-choice";
import { BuilderRefused, SendError } from "./refused";
import { SideColumn } from "./side-column";
import { Topup } from "./topup";
import type { AddedMatches, OfferRequest } from "./types";
import { useSendOffer } from "./use-send-offer";

/** What the countered offer asked of the viewer: its objekts, and the collections of its any-copy asks. */
function counterAsks(request: OfferRequest) {
  const asked = request.counter === undefined ? [] : (request.prefill?.give ?? []);
  return {
    ids: new Set(asked.flatMap((pick) => pick.objektId ?? [])),
    slugs: new Set(asked.flatMap((pick) => (pick.objektId === null ? [pick.collectionSlug] : []))),
  };
}

export function BuilderForm({
  request,
  onDraft,
  onSent,
  onLeave,
  region,
  added,
}: {
  request: OfferRequest;
  /** hands over whether the draft holds anything, so leaving it can ask first */
  onDraft: (holds: (() => boolean) | null) => void;
  /** the offer is in the conversation, which the caller goes to once `ready` settles */
  onSent: (conversationId: number, ready: Promise<unknown>) => void;
  /** Cancel: leaves the page */
  onLeave: () => void;
  /** the caller's status region above the sides, which the matches line is drawn into */
  region?: HTMLElement | null;
  /** what the matches added when the builder opened */
  added?: AddedMatches;
}) {
  const { to, name, prefill } = request;
  const { currency: preferred, codes, formatConverted } = useCurrency();

  const [give, setGive] = useState<OfferPick[]>(prefill?.give ?? []);
  const [get, setGet] = useState<OfferPick[]>(prefill?.get ?? []);
  const [seen, setSeen] = useState<Collections>(prefill?.collections ?? {});
  const [topup, setTopup] = useState(() => initialTopup(prefill?.topup, added?.nearTopup));
  const topupNow = topupValue(topup, preferred);
  const [note, setNote] = useState(prefill?.note ?? "");
  const [picking, setPicking] = useState<OfferSide | null>(null);
  const [nearLeft, setNearLeft] = useState<NearGroup[]>(added?.near ?? []);
  const [nearKeys, setNearKeys] = useState(added?.nearKeys ?? { give: [], get: [] });
  // what Remove matches took out, while Undo can put it back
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

  const theirs = useQuery(theirCandidatesOptions(to));
  const rules = theirs.data?.partnerRules;
  // unknown until the partner's lists have loaded; an error leaves it on lists, which refuse alone
  const source: GetSource | undefined = theirs.isPending ? undefined : sourceOf(theirs.data ?? {});
  // every offer to a partner with lists is on one of their posts: the sender chooses it under
  // Offer on, from their posts on Trade while You get asks from lists, then their Buy posts; a
  // counter offers no Buy post, as it answers the partner's own offer
  const onePost = rules?.onePost === true;
  const wantLists = theirs.data?.wantLists ?? [];
  const choices = onePost
    ? postChoicesOf(theirs.data ?? {}, {
        lists: source === "lists",
        buy: request.counter === undefined,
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
  // undefined until the sender chooses
  const [chosenPost, setChosenPost] = useState<string | undefined>(undefined);
  const postKey = onePost ? chosenPostOf(choices, chosenPost, openPost) : null;
  const chosen = choices.find((post) => postKeyOf(post) === postKey) ?? null;
  const postSlug = chosen?.slug ?? null;
  const postName = chosen?.name ?? null;
  const onBuyPost = chosen?.buy === true;
  const theirFlags = new Map((theirs.data?.items ?? []).map((item) => [pickKey(item), item]));
  const collections: Collections = {
    ...theirs.data?.collections,
    ...seen,
  };
  // a counter's own picks come with no flags: one read of those objekts carries them
  const unflagged = give
    .flatMap((pick) => (pick.objektId !== null && pick.flags === null ? [pick.objektId] : []))
    .toSorted();
  const ownCheck = useQuery(myObjektsOptions(to, unflagged));
  const myFlags = new Map((ownCheck.data?.items ?? []).map((item) => [pickKey(item), item]));
  const flagsOf = (pick: OfferPick) => pickFlags(pick, theirFlags) ?? pickFlags(pick, myFlags);
  const estimatedOf = (pick: OfferPick) => pickEstimated(pick, theirFlags);

  // a counter's any-copy asks: each takes one free copy of the viewer's own, when there is one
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

  // an ask for one collection of a list (Make offer for this objekt) takes a copy that list
  // offers, once their lists have loaded
  const getShown = resolveGetAsks(get, theirs.data?.items ?? []);
  const loadingGet = new Set(
    theirs.isPending
      ? get.filter((pick) => pick.objektId === null && pick.listSlug !== null).map((p) => p.key)
      : [],
  );

  const postReason = (pick: OfferPick) => {
    return postProblem(pick, choices.length > 0, postSlug) === "other_post"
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
    counter: request.counter !== undefined,
  });
  // the post the offer is held by, whose own item decides; none on an offer on no post
  const heldOpen =
    offerOn.gives === "every"
      ? undefined
      : heldPostOf(theirs.data?.posts, offerOn.input)?.openToOffers;
  const gives = giveRule(rules, offerOn.gives, heldOpen);
  // "Not on their Want": the builder's own read of which gives are on the Want, never the
  // server's check, which reads no want list while the holding post is open
  const level = markLevel(gives, offerOn.gives, heldOpen);
  const asked = counterAsks(request);
  const markable = giveShown
    .flatMap((pick) =>
      pick.objektId !== null &&
      !asked.ids.has(pick.objektId) &&
      !asked.slugs.has(pick.collectionSlug)
        ? [pick.objektId]
        : [],
    )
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
          : wantedRead.data,
    asked,
  });
  // a partner with no lists has no select: the header still names the Buy post a start asks on
  const headerName =
    postName ??
    (!onePost && offerOn.input.wantList !== undefined
      ? wantLists.find((list) => list.slug === offerOn.input.wantList)?.name
      : undefined);
  const reasonOf = (side: OfferSide, pick: OfferPick) =>
    (side === "get" ? postReason(pick) : null) ??
    (side === "give" && marks.get(pick.key) === "refuse" ? m.offer_flag_not_wanted() : null) ??
    pickProblem(side, pick, {
      get: getShown,
      live: side === "give" ? myFlags : theirFlags,
      loaded: theirs.data !== undefined,
      nameOf: (p) => itemName(p, collections),
    });

  // prices are the post's under Offer on, information only: nothing here reaches the request
  const salePrices =
    postSlug !== null && !onBuyPost ? theirs.data?.salePrices?.[postSlug] : undefined;
  const sendableGet = (pick: OfferPick) => reasonOf("get", pick) === null;
  const priceOf = (pick: OfferPick) => {
    const ask = shownAsk(salePrices, pick, sendableGet);
    return ask && salePrices ? askCaption(ask, salePrices.currency) : null;
  };
  const total = askingTotal(getShown, salePrices, sendableGet);
  const totalCode = total ? totalTopupCode(total.currency, codes) : null;
  const offerTotal = () => {
    if (!total || totalCode === null) return;
    flushSync(() => setTopup((t) => topupFromTotal(t, total, totalCode)));
    amountRef.current?.focus();
  };

  const gate = sendGate({
    give: giveShown,
    get: getShown,
    blocked:
      loadingGet.size > 0 ||
      giveShown.some((pick) => reasonOf("give", pick) !== null) ||
      getShown.some((pick) => reasonOf("get", pick) !== null),
    topup: topupNow,
    note,
  });
  const { noteLength, noteTooLong, topupError } = gate;

  const { give: addedGive, get: addedGet } = addedKeys(added, nearKeys);
  const names = (picks: readonly OfferPick[]) =>
    joinList(picks.map((pick) => itemName(pick, collections)));
  const addNear = (group: NearGroup) => {
    // a pick already on the side stays the sender's own, and a full side takes no more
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
      setNearLeft((groups) => groups.filter((g) => g !== group));
      setTopup(topupForNear(topup, group.verb, fresh));
    });
    // the line and its button are gone: focus stays in the status region
    (removeRef.current ?? undoRef.current)?.focus();
  };
  const topupReason = topup.near
    ? (topup.near.verb === "sell" ? m.offer_topup_near_sell : m.offer_topup_near_buy)({
        name,
        objekts: names(topup.near.picks),
      })
    : undefined;
  const line = matchesLine({ added, nearKeys, give, get, removed });
  const removeMatches = () => {
    const gave = takeOutAdded(give, addedGive);
    const got = takeOutAdded(get, addedGet);
    // a top-up the near picks opened, still with no amount, goes with them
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
    flushSync(() => {
      setGive((current) => putBack(current, removed.give));
      setGet((current) => putBack(current, removed.get));
      setTopup(topupRestored(topup, removed.topupNear));
      setRemoved(null);
    });
    removeRef.current?.focus();
  };
  const {
    create,
    send: sendOffer,
    error,
    refused,
    refusedBy,
    clearFailure,
  } = useSendOffer({
    onSent,
    give: giveShown,
    get: getShown,
    estimatedOf,
    collections,
  });

  // leaving while the send is on its way asks nothing: the send goes on either way, and a
  // refusal that lands after leaving shows as a toast
  const holdsDraft =
    !create.isPending && holdsDraftOf({ give, get, topup: topupNow, note }, prefill);

  useEffect(() => {
    onDraft(() => holdsDraft);
    return () => onDraft(null);
  }, [onDraft, holdsDraft]);

  const send = () => {
    if (topupError !== null) {
      // the error is drawn before focus lands, so the field is read with it
      flushSync(() => setTopup(touchTopup));
      amountRef.current?.focus();
      return;
    }
    if (!gate.canSend) return;
    clearFailure();
    sendOffer({
      ...offerInput(to, { give: giveShown, get: getShown, topup: topupNow, note }),
      counters: request.counter,
      ...offerOn.input,
    });
  };

  const sides = { give: [give, setGive], get: [get, setGet] } as const;
  const ruleLine = (side: OfferSide) => {
    if (side === "give") {
      if (gives === null) {
        return [...marks.values()].includes("warn") ? m.offer_rule_open_warn({ name }) : null;
      }
      if (gives === "all") return m.offer_rule_wanted_only({ name });
      if (gives === "none") {
        return m.offer_rule_wanted_none({ name, post: postName ?? postSlug! });
      }
      const buy = typeof offerOn.gives === "object" && offerOn.gives.buy;
      return m.offer_rule_wanted_post({
        name,
        post: buy
          ? (wantLists.find((list) => list.slug === gives.want)?.name ?? gives.want)
          : (postName ?? postSlug!),
      });
    }
    if (onBuyPost) return m.offer_rule_buy_post({ post: postName ?? postSlug! });
    if (source === "none") return m.offer_rule_asks_closed({ name });
    if (choices.filter((post) => !post.buy).length < 2) return null;
    return m.offer_rule_one_post();
  };
  const shown = { give: giveShown, get: getShown };

  // a target the sender may not reach is refused before anything can be picked
  const upFront = offerRefusalOf(theirs.error);
  if (upFront) {
    return <BuilderRefused refusal={upFront} status={region !== undefined} onLeave={onLeave} />;
  }

  const matchesPortal =
    region && (line || nearLeft.length > 0)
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
            {/* an offer on a Buy post asks for nothing, so You get's near matches can't be added */}
            {nearLeft
              .filter((group) => !(onBuyPost && group.side === "get"))
              .map((group) => (
                <NearLine
                  key={`${group.side}:${group.verb}`}
                  group={group}
                  names={names(group.picks)}
                  onAdd={() => addNear(group)}
                />
              ))}
          </div>,
          region,
        )
      : null;

  return (
    <>
      {matchesPortal}
      <BuilderBody
        status={region !== undefined}
        sides={
          <>
            {choices.length > 1 && postKey !== null && openPost !== undefined ? (
              <div className="flex">
                <SingleSelect
                  label={m.offer_post_label()}
                  options={choices.map((post) => {
                    const { label, text } = listOption(post);
                    return { value: postKeyOf(post), label, text };
                  })}
                  value={postKey}
                  defaultValue={openPost}
                  showValue
                  onChange={setChosenPost}
                />
              </div>
            ) : headerName ? (
              <p className="text-muted-foreground text-sm">
                {m.offer_on_post({ post: headerName })}
              </p>
            ) : null}
            <div className="grid min-w-0 gap-6 md:grid-cols-2">
              {(["give", "get"] as const).map((side) => {
                const [picks, setPicks] = sides[side];
                return (
                  <SideColumn
                    key={side}
                    side={side}
                    name={name}
                    picks={shown[side]}
                    collections={collections}
                    flagsOf={flagsOf}
                    anyLeft={(pick) =>
                      side === "get" ? anyAvailable(pick, getShown, theirFlags) : null
                    }
                    estimatedOf={estimatedOf}
                    reasonOf={(pick) => reasonOf(side, pick)}
                    warnOf={(pick) =>
                      side === "give" && marks.get(pick.key) === "warn"
                        ? m.offer_flag_not_wanted()
                        : null
                    }
                    refused={refused}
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
                    loading={side === "give" ? loadingAsks : loadingGet}
                    source={source}
                    onAdd={() => setPicking(side)}
                    onRemove={(pick) => setPicks(takeOut(picks, pick))}
                    onRemoveMany={(rows) => setPicks(takeOutAll(picks, rows))}
                    priceOf={side === "get" && salePrices ? priceOf : undefined}
                    total={
                      side === "get" && total
                        ? {
                            total,
                            converted: formatConverted(total.amount, total.currency),
                            canOffer: canOfferTotal(total, topupNow, codes),
                            onOffer: offerTotal,
                          }
                        : null
                    }
                  />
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
            <Topup
              amountRef={amountRef}
              on={topup.on}
              onToggle={(on) => setTopup((t) => toggleTopup(t, on))}
              amount={topup.amount}
              onAmount={(next) => setTopup((t) => ({ ...t, amount: next, touched: true }))}
              onAmountBlur={() => setTopup(touchTopup)}
              currency={topupNow.currency}
              onCurrency={(c) => setTopup((t) => ({ ...t, chosenCurrency: c }))}
              payer={topup.payer}
              onPayer={(p) => setTopup((t) => ({ ...t, payer: p }))}
              error={topup.touched ? topupError : null}
              reason={topupReason}
              name={name}
            />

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

            <SendingAs />

            <SendError id={errorId} error={error} />
          </div>
        }
        hint={
          <p id={hintId} className="text-muted-foreground text-xs text-pretty">
            {gate.hint}
          </p>
        }
        cancel={
          <Button variant="outline" onClick={onLeave}>
            {m.common_modal_cancel()}
          </Button>
        }
        send={
          <Button
            disabled={gate.disabled}
            // a topup's reason stays clickable, so a send attempt shows it at the field
            aria-disabled={gate.ariaDisabled || undefined}
            className="flex-1 aria-disabled:opacity-64"
            loading={create.isPending}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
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
                if (!next) setPicking(null);
              }}
              side={picking}
              to={to}
              name={name}
              source={source ?? "lists"}
              theirLists={theirs.data?.lists ?? []}
              startList={request.startList}
              rules={{
                wantedOnly: gives !== null && gives !== "none",
                ...(typeof gives === "object" && gives !== null && { wantList: gives.want }),
                closedWants: gives === "all",
                ...(onePost &&
                  postSlug !== null && {
                    post: { slug: postSlug, name: postName ?? postSlug, prices: salePrices },
                  }),
              }}
              // the side as shown, so a copy standing in for an ask can be swapped for another
              picked={shown[picking]}
              onDone={(picks, found) => {
                // a picked copy is the sender's own now, no longer standing in for an ask
                sides[picking][1](picks.map(({ replaces: _r, ...pick }) => pick));
                setSeen((current) => ({ ...current, ...found }));
                setPicking(null);
              }}
            />
          ) : null
        }
      />
    </>
  );
}
