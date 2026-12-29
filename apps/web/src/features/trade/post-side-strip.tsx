import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Link } from "@tanstack/react-router";
import { type ReactNode, type RefObject } from "react";

import { MoreCount } from "@/components/shared/more-count";
import { getListLinkOption } from "@/features/list/list-link";
import { LIST_TYPE_LABEL, LIST_TYPE_TONE } from "@/features/list/list-type-labels";
import { ratioSideOf } from "@/features/list/ratio-text";
import type { SetTileView } from "@/features/list/set-tile-view";
import { MATCH_CHIP, TILE } from "@/features/objekt/thumb-grid";
import { nearCountText } from "@/lib/near-text";
import { formatCount } from "@/lib/number";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { MatchedListsChip } from "./matched-lists";
import { PostStrip, SIDE_LINK } from "./post-side";
import type { PersonPostData } from "./post-types";
import { RuleTiles } from "./rule-tile";
import { offerActions } from "./set-offer-actions";
import { SetTiles } from "./set-tile";
import { feedSetViews, looseCopies } from "./set-tiles";
import { SideItemsSheet } from "./side-items-sheet";
import type { SideProps } from "./side-props";

const STRIP_MORE =
  "hover:text-foreground focus-visible:ring-ring text-xs outline-none focus-visible:ring-2";

const NO_LIST_IDS: readonly number[] = Object.freeze([]);

export function SideStrip({
  lead,
  side,
  count,
  matchedListIds = NO_LIST_IDS,
  ruleMatches,
  narrowed,
  collections,
  onOpen,
  onShowAll,
  owner = false,
  label,
  note,
  onOfferSet,
}: SideProps & {
  onOfferSet?: (set: SetTileView) => void;
  lead?: ReactNode;
  note?: ReactNode;
  count: number;
  matchedListIds?: readonly number[];
  ruleMatches?: PersonPostData["ruleMatches"];
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onShowAll: (returnTo?: HTMLElement | null) => void;
}) {
  const { list } = side;
  const role = LIST_TYPE_LABEL[side.role]();
  const inCollections = narrowed && count > 0;
  const total = inCollections ? side.collectionCount : side.copyCount + side.others;
  const near = side.near;
  const ratioSide = ratioSideOf(side.role);
  const sets =
    side.sets &&
    feedSetViews(side.sets, { collections, currency: list.currency, near: near?.verb });
  const roleText = narrowed && count === 0 ? `${role} ${side.copyCount}` : role;
  const text = (
    <>
      {label !== undefined ? (
        <span className="shrink-0">{roleText}</span>
      ) : (
        <Link
          {...getListLinkOption(list)}
          title={list.name}
          className={cn(SIDE_LINK, "flex w-fit max-w-full min-w-0 items-baseline gap-1.5")}
        >
          <span className="shrink-0">{roleText}</span>
          <span aria-hidden className="text-muted-foreground shrink-0">
            ·
          </span>
          <span className="text-foreground min-w-0 truncate">{list.name}</span>
        </Link>
      )}
      {count > 0 ? (
        <MatchedListsChip
          listIds={matchedListIds}
          ruleMatches={ruleMatches}
          near={near}
          className={cn(MATCH_CHIP, "shrink-0 rounded-sm border px-1.5")}
        >
          {side.role === "want"
            ? m.trade_list_count_you_have({ count: formatCount(count) })
            : m.trade_list_count_you_want({ count: formatCount(count) })}
        </MatchedListsChip>
      ) : null}
      {near ? (
        count > 0 ? (
          <span className="text-muted-foreground shrink-0">
            <span aria-hidden>· </span>
            {nearCountText(near.verb, near.count)}
          </span>
        ) : (
          <MatchedListsChip
            listIds={[]}
            near={near}
            className="text-muted-foreground shrink-0 rounded"
          >
            {nearCountText(near.verb, near.count)}
          </MatchedListsChip>
        )
      ) : null}
    </>
  );

  return (
    <PostStrip
      lead={lead}
      label={text}
      tone={TONE_INK[LIST_TYPE_TONE[side.role]]}
      items={side.items.map((item) => ({
        key: item.entryId,
        slug: item.slug,
        qty: item.qty,
        ringed: item.ringed,
        near:
          item.near && near
            ? { verb: near.verb, role: side.role, theirList: list.name, myListIds: item.near }
            : undefined,
        ratio: item.ratio,
        reprint: item.reprint,
        version: item.version,
      }))}
      ratio={ratioSide ? { side: ratioSide, owner } : undefined}
      hidden={side.more}
      copies={inCollections ? undefined : looseCopies(side)}
      rules={
        side.rules.length > 0 ? (
          <RuleTiles
            tiles={side.rules}
            collections={collections}
            onOpen={onOpen}
            owner={owner}
            sideMatched={count}
          />
        ) : sets ? (
          <SetTiles
            sets={sets}
            more={side.moreSets}
            onMore={() => onShowAll()}
            onRest={onShowAll}
            onOpen={(objekt, set) => onOpen(objekt, { set })}
            actions={offerActions(side.role, sets, list.currency, onOfferSet)}
          />
        ) : undefined
      }
      collections={collections}
      onOpen={onOpen}
      note={note}
      more={(count) => (
        <button
          type="button"
          className={cn(TILE, STRIP_MORE, "w-full cursor-pointer")}
          onClick={() => onShowAll()}
        >
          <MoreCount count={count} />
        </button>
      )}
      othersLink={
        narrowed && total > 0 ? (
          label !== undefined ? (
            <button
              type="button"
              className={cn(
                "text-muted-foreground hover:text-foreground cursor-pointer text-xs whitespace-nowrap",
                SIDE_LINK,
              )}
              onClick={() => onShowAll()}
            >
              {m.trade_strip_total({ total: formatCount(total) })}
            </button>
          ) : (
            <Link
              {...getListLinkOption(list)}
              className={cn(
                "text-muted-foreground hover:text-foreground text-xs whitespace-nowrap",
                SIDE_LINK,
              )}
            >
              {m.trade_strip_total({ total: formatCount(total) })}
            </Link>
          )
        ) : undefined
      }
    />
  );
}

export function SideAllDialog({
  side,
  narrowed,
  collections,
  onOpen,
  open,
  onOpenChange,
  finalFocus,
  owner = false,
  actions,
  label,
  onOfferSet,
}: SideProps & {
  onOfferSet?: (set: SetTileView) => void;
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus?: RefObject<HTMLElement | null>;
  actions?: ReactNode;
}) {
  return (
    <SideItemsSheet
      side={side}
      narrowed={narrowed}
      open={open}
      onOpenChange={onOpenChange}
      onOpen={onOpen}
      finalFocus={finalFocus}
      owner={owner}
      actions={actions}
      label={label}
      onOfferSet={onOfferSet}
      rules={
        side.rules.length > 0 ? (
          <RuleTiles
            tiles={side.rules}
            collections={collections}
            onOpen={(objekt) => {
              onOpenChange(false);
              onOpen(objekt);
            }}
            owner={owner}
          />
        ) : undefined
      }
    />
  );
}
