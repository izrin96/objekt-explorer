import {
  ArrowFatLineDownIcon,
  ArrowSquareOutIcon,
  ChatCircleIcon,
  DotsThreeIcon,
  EyeIcon,
  EyeSlashIcon,
  FlagIcon,
  HandshakeIcon,
  PencilSimpleIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react";
import { namedByLabel, startForPost } from "@repo/api/schemas/trade-post";
import { reprintField } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Link } from "@tanstack/react-router";
import { type ReactNode, type RefObject, use, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { FramePanel } from "@/components/ui/frame";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { useStartConversation } from "@/features/chat/use-start-conversation";
import { LIST_TYPE_LABEL } from "@/features/list/list-type-labels";
import type { SetTileView } from "@/features/list/set-tile-view";
import { TagBadges } from "@/features/list/tag-label";
import { useSafetyDialogs } from "@/features/moderation/safety-dialogs";
import { isReprint } from "@/features/objekt/reprint";
import { useOpenOffer } from "@/features/offers/use-open-offer";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import {
  type HidePostRef,
  useCopyTradeLink,
  useHidePostWithUndo,
  useTakeDownPost,
  useUnhidePost,
} from "./actions";
import type { Surface } from "./browse-search";
import { useOpenComposer } from "./composer/use-open-composer";
import { CopyLinkItem, ReasonItem } from "./copy-link-item";
import { isEmptySide } from "./empty-side";
import type { ObjektAsk, OpenObjekt, OpenSideObjekt } from "./near";
import { feedWantHolds, offerRuleOf } from "./offer-rule";
import { anchorOf } from "./person-page";
import { listCount, matchedListIds } from "./person-row";
import { usePlanLists } from "./post-plan";
import { EmptySide, OfferRuleNote, SideNotes } from "./post-side";
import { SideStrip } from "./post-side-strip";
import { PostTitle } from "./post-title";
import { postTitleText } from "./post-title-text";
import type { PersonPostData, PostSideData } from "./post-types";
import { setOfferLabel } from "./set-tiles";
import { SideCompareContext } from "./side-compare-context";
import { SideItemsSheet } from "./side-items-sheet";
import { NoProfileOffer, type TradeContact } from "./trade-actions";
import { PostRatioWords, TradeSides } from "./trade-row";
import { unringed } from "./unringed";

function HidePostItem({ post, hidden }: { post: HidePostRef; hidden: boolean }) {
  const hide = useHidePostWithUndo();
  const unhide = useUnhidePost();

  return hidden ? (
    <MenuItem onClick={() => unhide.mutate(post)}>
      <EyeIcon />
      {m.trade_post_unhide()}
    </MenuItem>
  ) : (
    <MenuItem onClick={() => hide(post)}>
      <EyeSlashIcon />
      {m.trade_post_hide()}
    </MenuItem>
  );
}

export function PostBlock({
  post,
  surface,
  own,
  signedIn,
  ownerId,
  contact,
  name,
  handle,
  offerHandle,
  focused,
  swapChip,
  collections,
  onOpen,
}: {
  post: PersonPostData;
  surface: Surface;
  own: boolean;
  signedIn: boolean;
  ownerId: string;
  contact: TradeContact;
  name: string;
  handle: string | null;
  offerHandle: string | null;
  focused: boolean;
  swapChip?: ReactNode;
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: OpenObjekt;
}) {
  const shown = own ? unringed(post) : post;
  const strips = shown.sides.filter((side) => !isEmptySide(side));
  const title = postTitleText(post);
  const tag = (
    <>
      <TagBadges tags={post.tags} className="flex-wrap font-sans" />
      <PostTitle name={post.name} number={post.number} />
      {swapChip ? <span className="flex font-sans">{swapChip}</span> : null}
    </>
  );
  const offerRule = offerRuleOf(post.openToOffers, feedWantHolds(post.sides));
  const loneRatio = (strips.length === 1 && post.ratio) || undefined;
  const wantInStrip = strips.some((side) => side.role === "want");
  const labelOf = (side: PostSideData) =>
    namedByLabel(side.list.name, post.number) ? title : undefined;
  const viewable = shown.sides.filter(
    (side) => !isEmptySide(side) || (labelOf(side) !== undefined && side.others > 0),
  );
  const anchor = anchorOf(post);
  const copyLink = useCopyTradeLink();
  const offering = post.sides.find((side) => side.role !== "want");
  const compare = use(SideCompareContext);
  const openOffer = useOpenOffer();
  const conversation = useStartConversation();
  const menuRef = useRef<HTMLButtonElement>(null);
  const [allOpen, setAllOpen] = useState<number | null>(null);
  const [mounted, setMounted] = useState<ReadonlySet<number>>(new Set());
  const returnRef = useRef<HTMLElement | null>(null);
  const [returns, setReturns] = useState(false);
  const [seeAll, setSeeAll] = useState(false);
  const [reportRequest, setReportRequest] = useState(0);
  const showAll = (listId: number, returnTo: HTMLElement | null = null, fromSeeAll = false) => {
    // committed closed first: Base UI skips the enter animation of a sheet that mounts open
    if (!mounted.has(listId))
      flushSync(() => setMounted((current) => new Set(current).add(listId)));
    returnRef.current = returnTo;
    setSeeAll(fromSeeAll);
    setReturns(returnTo !== null);
    setAllOpen(listId);
  };
  const offersHere = contact.kind === "open" && !!anchor && offerHandle !== null;
  const noProfileOffer = contact.kind === "open" && !!anchor && offerHandle === null;
  const messageAbout = () => {
    if (contact.kind !== "open" || !anchor) return;
    const withMatch = strips.some((side) => listCount(post, side) > 0);
    conversation.start(
      { kind: "list", slug: anchor.list.slug },
      { kind: "post", listSlug: anchor.list.slug, postId: post.id, withMatch },
    );
  };
  const openNear: OpenObjekt = (objekt, near, ask) =>
    onOpen(
      objekt,
      near && {
        ...near,
        person: name,
        makeOffer: offersHere ? () => makeOffer(objekt.slug) : undefined,
      },
      ask,
    );
  const openFrom =
    (side: PostSideData): OpenSideObjekt =>
    (objekt, { near, price, set } = {}) => {
      if (set) return openNear(objekt, undefined, setAsk(side, set, objekt.slug));
      const ask: ObjektAsk | undefined =
        offersHere && side.role !== "want"
          ? {
              person: name,
              list: side.list.name,
              sale: side.role === "sale",
              price,
              offer: () =>
                openOffer({
                  handle: offerHandle,
                  to: { list: anchor.list.slug },
                  startList: side.list.slug,
                  postId: post.id,
                  ask: {
                    collectionSlug: objekt.slug,
                    objektId: null,
                    serial: null,
                    ...reprintField(isReprint(objekt)),
                  },
                }),
            }
          : undefined;
      openNear(objekt, near, ask);
    };
  const offerSet = (side: PostSideData) =>
    offersHere && side.role !== "want"
      ? (set: SetTileView, slug?: string) => {
          setAllOpen(null);
          openOffer({
            handle: offerHandle,
            to: { list: anchor.list.slug },
            startList: side.list.slug,
            postId: post.id,
            ask: {
              collectionSlug: slug ?? set.objekts[0]!.slug,
              objektId: null,
              serial: null,
            },
            set: set.id,
          });
        }
      : undefined;
  const setAsk = (side: PostSideData, set: SetTileView, slug: string): ObjektAsk => {
    const offer = offerSet(side);
    return {
      set: { name: set.name, label: set.label },
      button:
        offer && side.role !== "want"
          ? {
              label: setOfferLabel(side.role, set, side.list.currency),
              offer: () => offer(set, slug),
            }
          : undefined,
    };
  };
  const makeOffer = (addNear?: string) => {
    if (!anchor || offerHandle === null) return;
    const matched =
      !own &&
      (addNear !== undefined || strips.some((side) => listCount(post, side) > 0 || side.near));
    openOffer({
      handle: offerHandle,
      to: { list: anchor.list.slug },
      startList: offering?.list.slug ?? anchor.list.slug,
      postId: post.id,
      matches: matched
        ? {
            list: compare.list,
            mutual: compare.mutual || undefined,
            post: anchor.list.slug,
            postId: post.id,
          }
        : undefined,
      near: addNear,
    });
  };

  const linkReason = handle ? null : m.trade_post_copy_link_no_profile();
  const sheetActions =
    contact.kind === "open" && anchor ? (
      <>
        <Button
          variant="outline"
          onClick={() => {
            setAllOpen(null);
            messageAbout();
          }}
        >
          <ChatCircleIcon />
          {m.trade_post_message()}
        </Button>
        {offersHere ? (
          <Button
            onClick={() => {
              setAllOpen(null);
              makeOffer();
            }}
          >
            <HandshakeIcon />
            {m.trade_post_make_offer()}
          </Button>
        ) : (
          <NoProfileOffer name={name} label={m.trade_post_make_offer()} size="default" />
        )}
      </>
    ) : undefined;
  const postItems = anchor ? (
    <>
      {viewable.length > 0 ? (
        <>
          {viewable.map((side) => (
            <MenuItem key={side.list.id} onClick={() => showAll(side.list.id, menuRef.current)}>
              <SquaresFourIcon />
              {labelOf(side)
                ? m.trade_post_show_all_role({ role: LIST_TYPE_LABEL[side.role]() })
                : m.trade_post_show_all({ list: side.list.name })}
            </MenuItem>
          ))}
          <MenuSeparator />
        </>
      ) : null}
      {focused ? null : (
        <ReasonItem
          icon={ArrowSquareOutIcon}
          label={m.trade_post_view()}
          reason={linkReason}
          link={
            handle ? (
              <Link
                to="/trade/@{$handle}/$slug"
                params={{ handle, slug: anchor.list.slug }}
                preload={false}
              />
            ) : undefined
          }
        />
      )}
      <CopyLinkItem
        reason={linkReason}
        onCopy={() => {
          if (handle) void copyLink({ handle, slug: anchor.list.slug });
        }}
      />
      {!own && signedIn ? (
        <>
          <MenuSeparator />
          <HidePostItem post={{ postId: post.id }} hidden={post.hidden} />
          <MenuItem onClick={() => setReportRequest((n) => n + 1)}>
            <FlagIcon />
            {m.trade_post_report()}
          </MenuItem>
        </>
      ) : null}
    </>
  ) : null;

  return (
    <FramePanel
      aria-current={focused || undefined}
      className={cn(
        "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-2 p-3",
        focused && "ring-accent-solid ring-2",
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        {focused ? <span className="sr-only">{m.trade_post_linked()}</span> : null}
        {strips.length === 0 ? tag : null}
        <TradeSides
          ratio={post.ratio}
          strips={strips.map((side, index) => (
            <SideStrip
              key={side.list.id}
              lead={index === 0 ? tag : undefined}
              side={side}
              count={own ? 0 : listCount(post, side)}
              matchedListIds={own ? [] : matchedListIds(post, side)}
              ruleMatches={own || side.role === "want" ? undefined : post.ruleMatches}
              narrowed={post.narrowed}
              collections={collections}
              onOpen={openFrom(side)}
              onShowAll={(returnTo) => showAll(side.list.id, returnTo)}
              onSeeAll={() => showAll(side.list.id, null, true)}
              onOfferSet={offerSet(side)}
              label={labelOf(side)}
              note={
                side.role === "want" ? (
                  <OfferRuleNote rule={offerRule} inStrip ratio={loneRatio} />
                ) : loneRatio ? (
                  <p className="text-muted-foreground flex flex-wrap items-center gap-x-1.5 text-xs">
                    <PostRatioWords ratio={loneRatio} />
                  </p>
                ) : undefined
              }
            />
          ))}
        />
        {shown.sides.filter(isEmptySide).map((side) => (
          <EmptySide
            key={side.list.id}
            side={side}
            surface={surface}
            label={labelOf(side)}
            onShowAll={() => showAll(side.list.id)}
          />
        ))}
        {wantInStrip ? null : (
          <OfferRuleNote
            rule={offerRule}
            viewerHasNoneWanted={surface === "forYou" && offerRule === "want_only"}
          />
        )}
        <SideNotes sides={shown.sides} />
      </div>
      {anchor ? (
        <Menu>
          <MenuTrigger
            ref={menuRef}
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m.trade_post_menu({
                  list: post.name === null ? (labelOf(anchor) ?? anchor.list.name) : title,
                })}
                className="-me-1 -mt-1 self-start"
              />
            }
          >
            <DotsThreeIcon weight="bold" />
          </MenuTrigger>
          <MenuPopup align="end" className="min-w-44">
            {contact.kind === "open" ? (
              <>
                {offersHere ? (
                  <MenuItem onClick={() => makeOffer()}>
                    <HandshakeIcon />
                    {m.trade_post_make_offer()}
                  </MenuItem>
                ) : noProfileOffer ? (
                  <ReasonItem
                    icon={HandshakeIcon}
                    label={m.trade_post_make_offer()}
                    reason={m.trade_offer_no_profile({ name })}
                  />
                ) : null}
                <MenuItem onClick={messageAbout}>
                  <ChatCircleIcon />
                  {m.trade_post_message()}
                </MenuItem>
                <MenuSeparator />
              </>
            ) : null}
            {own ? <OwnPostItems slug={anchor.list.slug}>{postItems}</OwnPostItems> : postItems}
          </MenuPopup>
        </Menu>
      ) : null}
      {shown.sides
        .filter((side) => mounted.has(side.list.id))
        .map((side) => (
          <SideItemsSheet
            key={side.list.id}
            side={side}
            narrowed={post.narrowed}
            onOpen={openFrom(side)}
            open={allOpen === side.list.id}
            onOpenChange={(open) => setAllOpen(open ? side.list.id : null)}
            finalFocus={returns ? returnRef : undefined}
            onOfferSet={offerSet(side)}
            ratio={post.ratio ? m.ratio_post(post.ratio) : undefined}
            actions={sheetActions}
            label={labelOf(side)}
            seeAll={seeAll}
            startOnAll={seeAll || (surface === "browse" && post.narrowed)}
          />
        ))}
      {reportRequest > 0 && anchor ? (
        <PostReport
          key={reportRequest}
          userId={ownerId}
          name={name}
          postId={post.id}
          list={anchor.list.name}
          menuRef={menuRef}
        />
      ) : null}
    </FramePanel>
  );
}

function PostReport({
  userId,
  name,
  postId,
  list,
  menuRef,
}: {
  userId: string;
  name: string;
  postId: number;
  list: string;
  menuRef: RefObject<HTMLButtonElement | null>;
}) {
  const { openReport, dialogs } = useSafetyDialogs({
    userId,
    name,
    post: { postId, attachment: m.mod_report_post_attached({ list }) },
    finalFocus: menuRef,
  });
  useEffect(() => {
    openReport();
  }, []);
  return dialogs;
}

function OwnPostItems({ slug, children }: { slug: string; children: ReactNode }) {
  const openComposer = useOpenComposer();
  const planLists = usePlanLists();
  const takeDown = useTakeDownPost();
  return (
    <>
      <MenuItem onClick={() => openComposer(startForPost(planLists, slug))}>
        <PencilSimpleIcon />
        {m.trade_composer_edit_title()}
      </MenuItem>
      <MenuSeparator />
      {children}
      <MenuSeparator />
      <MenuItem onClick={() => void takeDown.takeDown(slug)}>
        <ArrowFatLineDownIcon />
        {m.trade_take_off()}
      </MenuItem>
    </>
  );
}
