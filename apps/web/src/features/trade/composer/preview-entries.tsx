import {
  ArrowsClockwiseIcon,
  CurrencyDollarIcon,
  NoteIcon,
  ScalesIcon,
  StackPlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useRef } from "react";

import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { AddToListProvider } from "@/features/list/add-to-list-dialog";
import { AddToListMenuItem } from "@/features/list/add-to-list-menu-item";
import type { StoredList } from "@/features/list/list-draft";
import { RatioChip } from "@/features/list/ratio-chip";
import { highestOwn, type RatioSide, ratioLabel, ratioName } from "@/features/list/ratio-text";
import type { Tile } from "@/features/list/want-tiles";
import { collectionName } from "@/features/objekt/collection-name";
import { ObjektCard, RATIO_ON_CARD } from "@/features/objekt/objekt-card";
import { isReprint, reprintName, versionName } from "@/features/objekt/reprint";
import { m } from "@/paraglide/messages";

import { tileName } from "./tile-name";

export function SideAddToList({
  stored,
  children,
}: {
  stored: StoredList | undefined;
  children: ReactNode;
}) {
  const bound = stored?.isProfileBind === true;
  return (
    <AddToListProvider
      address={bound ? (stored.profileAddress ?? undefined) : undefined}
      sourceList={bound && stored.hideSerial ? stored.slug : undefined}
    >
      {children}
    </AddToListProvider>
  );
}

type EntryAction = (tile: Tile<ListObjekt>, thumb: HTMLElement) => void;

export type EntryActions = {
  price: EntryAction | null;
  ratio: EntryAction | null;
  count: EntryAction | null;
  note: EntryAction | null;
  version: EntryAction | null;
  remove: EntryAction;
};

export function EntryThumb({
  tile,
  side,
  follows,
  actions,
  version: wanted,
}: {
  version?: ObjektVersion;
  tile: Tile<ListObjekt>;
  side: RatioSide | null;
  follows: FollowedRatio;
  actions: EntryActions;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [entry] = tile;
  const qty = tile.length > 1 ? tile.length : undefined;
  const own = side && highestOwn(tile, follows);
  const base = collectionName(entry.slug, entry);
  const name = tileName(
    wanted ? versionName(base, wanted) : reprintName(base, isReprint(entry)),
    tile,
  );
  const { price, ratio, count, version, note, remove } = actions;
  const run = (action: EntryAction) => {
    if (trigger.current) action(tile, trigger.current);
  };

  return (
    <Menu>
      <MenuTrigger
        ref={trigger}
        data-entry-thumb={String(entry.entryId)}
        aria-label={
          own && side
            ? m.trade_composer_objekt_options_ratio({
                name,
                ratio: ratioLabel(own, side, { owner: true }),
              })
            : m.trade_composer_objekt_options({ name })
        }
        title={own && side ? ratioName(own, side, { owner: true }) : undefined}
        className="rounded-photocard focus-visible:ring-ring @container relative block w-full cursor-pointer outline-none focus-visible:ring-2"
      >
        <ObjektCard objekt={entry} image="thumbnail" hideLabel qty={qty} version={wanted} />
        {own && side ? <RatioChip ratio={own} side={side} owner className={RATIO_ON_CARD} /> : null}
      </MenuTrigger>
      <MenuPopup align="start" className="min-w-44">
        <AddToListMenuItem objekts={[entry]} />
        {price ? (
          <MenuItem onClick={() => run(price)}>
            <CurrencyDollarIcon />
            {m.objekt_menu_set_price()}
          </MenuItem>
        ) : null}
        {ratio ? (
          <MenuItem onClick={() => run(ratio)}>
            <ScalesIcon />
            {m.objekt_menu_set_ratio()}
          </MenuItem>
        ) : null}
        {count ? (
          <MenuItem onClick={() => run(count)}>
            <StackPlusIcon />
            {m.want_count_set()}
          </MenuItem>
        ) : null}
        {version && canBeReprint(entry) ? (
          <MenuItem onClick={() => run(version)}>
            <ArrowsClockwiseIcon />
            {m.want_version_set()}
          </MenuItem>
        ) : null}
        {note ? (
          <MenuItem onClick={() => run(note)}>
            <NoteIcon />
            {m.note_set()}
          </MenuItem>
        ) : null}
        <MenuSeparator />
        <MenuItem variant="destructive" onClick={() => run(remove)}>
          <TrashIcon />
          {m.objekt_menu_remove_from_list()}
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
}
