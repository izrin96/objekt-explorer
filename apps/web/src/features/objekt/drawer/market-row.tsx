import {
  CaretRightIcon,
  ChatCircleIcon,
  DotsThreeIcon,
  HandshakeIcon,
  ListIcon,
  NoteIcon,
} from "@phosphor-icons/react";
import type { MarketListing } from "@repo/api/schemas/market";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { getListLinkOption } from "@/features/list/list-link";
import { buyLabel } from "@/features/offers/buy-label";
import { ProfileCell } from "@/features/profile/profile-hover-card";
import { formatCurrency } from "@/features/settings/currency-format";
import { FOCUS_RING } from "@/lib/a11y";
import { formatTimestamp } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { ObjektNoteText } from "../objekt-note";
import { ReprintChip } from "../reprint-chip";
import { isClearWithoutYear, listingPrice, listingSalePrice, sellerOf } from "./market-listing";

export type RowActions = {
  message: () => void;
  offer: (() => void) | null;
};

function ListingTime({ date }: { date: Date }) {
  const [now] = useState(Date.now);
  const full = formatTimestamp(date);
  const [day = "", ...time] = full.split(" ");
  const monthAt = day.indexOf("/") + 1;
  return (
    <time dateTime={date.toISOString()} title={full}>
      <span className="whitespace-nowrap">
        <span className={cn(isClearWithoutYear(date, now) && "max-[22rem]:hidden")}>
          {day.slice(0, monthAt)}
        </span>
        {day.slice(monthAt)}
      </span>
      <span className="whitespace-nowrap max-sm:hidden"> {time.join(" ")}</span>
    </time>
  );
}

export function MarketRow({
  item,
  currency,
  formatUsd,
  onOpenSerial,
  actions,
  closed,
}: {
  item: MarketListing;
  currency: string;
  formatUsd: (usd: number) => string;
  onOpenSerial: (serial: number) => void;
  actions: RowActions | null;
  closed: boolean;
}) {
  const { address, nickname, name: sellerName } = sellerOf(item);
  const { label, priced, converted } = listingPrice(item, currency, formatCurrency, formatUsd);

  return (
    <tr className="border-t">
      <th scope="row" className="px-3 py-1.5 text-left font-normal whitespace-nowrap">
        {item.serial === null ? (
          <span className="text-muted-foreground font-mono">—</span>
        ) : (
          <button
            type="button"
            className={cn(
              FOCUS_RING,
              "hover:text-foreground cursor-pointer rounded-sm font-mono font-medium underline-offset-2 hover:underline",
            )}
            onClick={() => onOpenSerial(item.serial ?? 0)}
          >
            #{item.serial}
          </button>
        )}
        {item.reprint ? <ReprintChip className="ms-1.5 align-middle" /> : null}
      </th>
      <td className="max-w-0 px-3 py-1.5">
        {address === null ? (
          <span className="text-muted-foreground font-mono">—</span>
        ) : (
          <ProfileCell
            address={address}
            nickname={nickname}
            title={nickname ?? address.toLowerCase()}
            className="-mx-3 -my-1.5 flex min-w-0 px-3 py-1.5 max-sm:-mx-1.5 max-sm:px-1.5"
            linkClassName={cn(
              "truncate underline-offset-2 hover:underline",
              nickname === null && "font-mono text-xs",
            )}
          >
            {sellerName}
          </ProfileCell>
        )}
        {item.note && (
          // relative: the seller link's padding reaches below its name, over this line
          <div className="text-muted-foreground relative flex items-center gap-1 text-xs">
            <NoteIcon className="size-3.5 shrink-0" aria-hidden />
            <ObjektNoteText
              note={item.note}
              className={cn(
                FOCUS_RING,
                "hover:text-foreground cursor-pointer rounded-sm text-left underline-offset-2 hover:underline pointer-coarse:py-1.5",
              )}
            />
          </div>
        )}
        {closed && (
          <div className="text-muted-foreground text-xs text-pretty">
            {m.trade_not_messageable()}
          </div>
        )}
      </td>
      <td className="text-muted-foreground px-3 py-1.5 text-xs tabular-nums max-sm:hidden">
        <ListingTime date={new Date(item.createdAt)} />
      </td>
      <td className="px-3 py-1.5 text-right whitespace-nowrap">
        <span className={cn("tabular-nums", priced ? "font-medium" : "text-muted-foreground")}>
          {label}
        </span>
        {converted !== null && (
          <div className="text-muted-foreground text-xs tabular-nums">≈{converted}</div>
        )}
        <div className="text-muted-foreground text-xs tabular-nums sm:hidden">
          <ListingTime date={new Date(item.createdAt)} />
        </div>
      </td>
      <td className="pe-1.5 max-sm:px-0!">
        {actions ? (
          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.objekt_market_listing_actions({
                    name: sellerName ?? m.objekt_market_seller(),
                  })}
                />
              }
            >
              <DotsThreeIcon weight="bold" />
            </MenuTrigger>
            <MenuPopup align="end" className="min-w-44">
              <MenuItem onClick={() => actions.message()}>
                <ChatCircleIcon />
                {m.chat_message()}
              </MenuItem>
              {actions.offer ? (
                <MenuItem onClick={actions.offer}>
                  <HandshakeIcon />
                  {buyLabel(listingSalePrice(item))}
                </MenuItem>
              ) : null}
              <MenuSeparator />
              <MenuItem render={<Link {...getListLinkOption(item.list)} />}>
                <ListIcon />
                {m.objekt_market_view_list()}
              </MenuItem>
            </MenuPopup>
          </Menu>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m.objekt_market_view_list_of({
              name: sellerName ?? m.objekt_market_seller(),
            })}
            render={<Link {...getListLinkOption(item.list)} />}
          >
            <CaretRightIcon />
          </Button>
        )}
      </td>
    </tr>
  );
}
