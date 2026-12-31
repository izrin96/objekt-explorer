import { CheckIcon, DotsThreeIcon } from "@phosphor-icons/react";
import type { SerialsOutput } from "@repo/api/schemas/collections";
import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { OwnedGridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DrawerDescription, DrawerHeader, DrawerPanel, DrawerTitle } from "@/components/ui/drawer";
import { Menu, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { Toggle } from "@/components/ui/toggle";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { formatCount } from "@/lib/number";
import { unobtainableSlugs } from "@/lib/unobtainables";
import { cn, scrollXOnlyClass } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { allTicked, useSelection } from "@/stores/selection";

import { ObjektFlip } from "../objekt-flip";
import { getCollectionShortNo, isObjektOwned } from "../objekt-utils";
import { collectionMetadataOptions, serialListOptions, transfersOptions } from "../queries";
import { isReprint } from "../reprint";
import { HoldersPanel } from "./holders";
import { MarketPanel } from "./market";
import { MetadataPanel } from "./metadata";
import { OwnedPanel, type OwnedRowMenu } from "./owned";
import { SerialsPanel } from "./serials";
import { ObjektSummary } from "./summary";
import { Timeline } from "./timeline";

export type DrawerTab = "owned" | "serials" | "market" | "metadata" | "holders";

const NO_SERIALS: SerialsOutput = { serials: [], spun: [], untransferable: [], reprints: [] };

export function DrawerBody({
  objekt,
  initialSerial,
  onSerialChange,
  marketVersion,
  tab,
  onTabChange,
  owned: ownedCopies,
  ownedMenu,
  selectable,
  tickIds = [objekt.id],
  menu,
  note,
}: {
  objekt: ValidObjekt;
  initialSerial?: number;
  onSerialChange?: (serial: number | undefined) => void;
  marketVersion?: ObjektVersion;
  tab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  owned?: OwnedGridObjekt[];
  ownedMenu?: OwnedRowMenu;
  selectable: boolean;
  tickIds?: readonly string[];
  menu?: ReactNode;
  note?: ReactNode;
}) {
  const isSelected = useSelection((s) => selectable && allTicked(s.ids, tickIds));
  const toggleSelect = useSelection((s) => s.toggle);
  const owned = isObjektOwned(objekt);
  const ownSerial = owned ? objekt.serial : null;
  const { getArtist } = useCosmoArtist();
  const [serial, setSerial] = useState<number | null>(initialSerial ?? ownSerial);
  // held here: the Market panel unmounts when another tab opens
  const [version, setVersion] = useState<ObjektVersion | "all">(marketVersion ?? "all");
  const changeSerial = (value: number) => {
    setSerial(value);
    onSerialChange?.(value);
  };
  const changeTab = (next: DrawerTab) => {
    if (next !== tab && onSerialChange) {
      if (tab === "serials") onSerialChange(undefined);
      else if (next === "serials") {
        const value = serial ?? serials.data?.serials[0];
        if (value !== undefined) onSerialChange(value);
      }
    }
    onTabChange(next);
  };

  const serialsTabRef = useRef<HTMLButtonElement>(null);
  const openSerial = (value: number) => {
    changeSerial(value);
    onTabChange("serials");
    serialsTabRef.current?.focus();
  };

  const metadata = useQuery(collectionMetadataOptions(objekt.slug));
  const serials = useQuery(serialListOptions(objekt.slug));

  const selected = serial ?? serials.data?.serials[0] ?? null;
  const transfers = useQuery(transfersOptions(objekt.slug, selected));

  const artistName = getArtist(objekt.artist)?.title ?? objekt.artist;

  return (
    <>
      <DrawerHeader className="flex-row items-start gap-2 pe-13 sm:pe-12">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <DrawerTitle className="font-display flex flex-wrap items-center gap-2">
            {objekt.member}
            <span className="font-sans text-base font-medium tracking-normal">
              {getCollectionShortNo(objekt)}
            </span>
            {isReprint(objekt) ? <span className="sr-only">{m.objekt_reprint()}</span> : null}
            {unobtainableSlugs.has(objekt.slug) && (
              <Badge variant="error" size="sm">
                {m.objekt_unobtainable()}
              </Badge>
            )}
          </DrawerTitle>
          <DrawerDescription className="sr-only">
            {artistName} · {objekt.season} · {objekt.class}
          </DrawerDescription>
        </div>
        {(selectable || menu) && (
          <div className="flex shrink-0 items-center gap-1.5">
            {selectable && (
              <Toggle
                variant="outline"
                size="sm"
                aria-label={m.objekt_select_aria()}
                pressed={isSelected}
                onPressedChange={() => toggleSelect(...tickIds)}
                className="data-pressed:bg-foreground data-pressed:text-background data-pressed:border-foreground data-pressed:hover:bg-foreground/90 dark:data-pressed:bg-foreground dark:data-pressed:hover:bg-foreground/90"
              >
                <CheckIcon weight="bold" />
              </Toggle>
            )}
            {menu && (
              <Menu>
                <MenuTrigger
                  render={
                    <Button variant="outline" size="icon-sm" aria-label={m.objekt_menu_aria()} />
                  }
                >
                  <DotsThreeIcon weight="bold" />
                </MenuTrigger>
                <MenuPopup align="end" className="min-w-44">
                  {menu}
                </MenuPopup>
              </Menu>
            )}
          </div>
        )}
      </DrawerHeader>
      <DrawerPanel className="flex flex-col gap-5">
        {note}
        <div
          className={cn(
            "grid gap-5 sm:grid-cols-[minmax(0,14rem)_1fr]",
            // the panel scrolls, so it would cut the glow above the card
            isReprint(objekt) && "pt-4",
          )}
        >
          <div className="w-full max-sm:mx-auto max-sm:max-w-[min(16rem,26dvh)]">
            <ObjektFlip objekt={objekt} />
          </div>
          <ObjektSummary objekt={objekt} artistName={artistName} serial={selected} />
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => changeTab(value as DrawerTab)}
          className="min-h-dvh"
        >
          <div
            onFocusCapture={(event) =>
              event.target.scrollIntoView({ block: "nearest", inline: "nearest" })
            }
            className="bg-popover sticky top-0 z-10"
          >
            <ScrollArea data-overflow-ok scrollFade className={scrollXOnlyClass}>
              <TabsList
                variant="underline"
                aria-label={m.objekt_tab_aria()}
                className="w-max min-w-full justify-start border-b"
              >
                {ownedCopies && (
                  <TabsTab value="owned">
                    {ownedCopies.length > 1
                      ? m.objekt_owned_count({
                          count: formatCount(ownedCopies.length),
                        })
                      : m.objekt_owned()}
                  </TabsTab>
                )}
                <TabsTab ref={serialsTabRef} value="serials">
                  {m.objekt_trades()}
                </TabsTab>
                <TabsTab value="market">{m.objekt_market()}</TabsTab>
                <TabsTab value="holders">{m.objekt_holders()}</TabsTab>
                <TabsTab value="metadata">{m.objekt_metadata()}</TabsTab>
              </TabsList>
            </ScrollArea>
          </div>
          {ownedCopies && (
            <TabsPanel value="owned">
              <OwnedPanel objekts={ownedCopies} menu={ownedMenu} onOpenSerial={openSerial} />
            </TabsPanel>
          )}
          <TabsPanel value="serials">
            <SerialsPanel
              serial={selected}
              lists={serials.data ?? NO_SERIALS}
              versioned={canBeReprint(objekt)}
              metadata={metadata}
              physical={objekt.onOffline === "offline"}
              loading={serials.isPending}
              failed={serials.isError && !serials.data}
              onRetry={() => void serials.refetch()}
              onSerialChange={changeSerial}
            >
              <Timeline serial={selected} query={transfers} />
            </SerialsPanel>
          </TabsPanel>
          <TabsPanel value="market">
            <MarketPanel
              slug={objekt.slug}
              version={version}
              onVersionChange={setVersion}
              onOpenSerial={openSerial}
            />
          </TabsPanel>
          <TabsPanel value="holders">
            <HoldersPanel slug={objekt.slug} physical={objekt.onOffline === "offline"} />
          </TabsPanel>
          <TabsPanel value="metadata">
            <MetadataPanel objekt={objekt} originals={metadata.data} />
          </TabsPanel>
        </Tabs>
      </DrawerPanel>
    </>
  );
}
