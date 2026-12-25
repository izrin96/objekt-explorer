import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { ReactNode } from "react";

import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { RatioChip } from "@/features/list/ratio-chip";
import { useRuleText } from "@/features/list/rules/words";
import { ObjektArtwork } from "@/features/objekt/objekt-artwork";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { RING, SlugTile } from "@/features/objekt/thumb-grid";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { PostSideData } from "./post-types";
import type { RuleFaceText } from "./rule-face";
import { useRuleFaceText } from "./use-rule-face-text";

type RuleTileData = PostSideData["rules"][number];

const BEHIND = ["", "opacity-70", "opacity-45"];

export function RuleFace({
  text,
  samples,
  chip,
}: {
  text: RuleFaceText;
  samples: readonly (ValidObjekt | undefined)[];
  chip?: ReactNode;
}) {
  const cards = samples.length > 0 ? samples : [undefined];
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-start">
      <span aria-hidden className="isolate flex shrink-0">
        {cards.map((objekt, i) => (
          <span
            key={objekt?.slug ?? `empty-${i}`}
            className={cn("@container w-10", i > 0 && "-ms-8")}
            style={{ zIndex: cards.length - i }}
          >
            <span
              className={cn(
                "bg-background ring-background rounded-photocard block ring-[1.5px]",
                text.viewerHasSome && i === 0 && RING,
              )}
            >
              <span
                className={cn(
                  "bg-muted aspect-photocard rounded-photocard relative block overflow-hidden",
                  BEHIND[i],
                )}
              >
                {objekt ? <ObjektArtwork objekt={objekt} /> : null}
              </span>
            </span>
          </span>
        ))}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-medium">
          <span className="min-w-0 text-pretty wrap-anywhere">{text.name}</span>
          {chip}
        </span>
        <span className="text-muted-foreground text-xs text-pretty wrap-anywhere">
          {text.about ? `${text.about} · ` : null}
          <span className={cn(text.viewerHasSome && "text-success-foreground")}>{text.count}</span>
          {text.prio ? ` · ${text.prio}` : null}
        </span>
      </span>
    </span>
  );
}

export function RuleTiles({
  tiles,
  collections,
  onOpen,
  owner = false,
}: {
  tiles: readonly RuleTileData[];
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: (objekt: ValidObjekt) => void;
  owner?: boolean;
}) {
  return (
    <ul
      className={cn(
        "-mx-1 -mt-1 grid gap-x-4 gap-y-2 p-1",
        tiles.length > 1 && "grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))]",
      )}
    >
      {tiles.map((tile) => (
        <li key={tile.ruleId} className="flex min-w-0">
          <RuleTile tile={tile} collections={collections} onOpen={onOpen} owner={owner} />
        </li>
      ))}
    </ul>
  );
}

function RuleTile({
  tile,
  collections,
  onOpen,
  owner,
}: {
  tile: RuleTileData;
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: (objekt: ValidObjekt) => void;
  owner: boolean;
}) {
  const ruleText = useRuleText();
  const text = useRuleFaceText()(tile.rule, tile.total, tile.matched ?? 0);
  const face = (
    <RuleFace
      text={text}
      samples={tile.samples.map((slug) => collections[slug])}
      chip={
        tile.ratio !== undefined ? <RatioChip ratio={tile.ratio} side="want" owner={owner} /> : null
      }
    />
  );

  if (!text.viewerHasSome) return face;
  return (
    <Popover>
      <PopoverTrigger className="hover:bg-accent/50 focus-visible:ring-ring min-w-0 cursor-pointer rounded-lg outline-none focus-visible:ring-2">
        {face}
      </PopoverTrigger>
      <PopoverPopup className="w-72">
        <PopoverTitle className="text-sm">
          {m.trade_rule_you_have_title({ rule: ruleText(tile.rule) })}
        </PopoverTitle>
        <ul className="mt-2 grid grid-cols-6 gap-1.5">
          {tile.matchedSlugs.map((slug) => {
            const collection = collections[slug];
            return (
              <li key={slug} className="@container">
                {collection ? (
                  <ObjektCard objekt={collection} image="thumbnail" hideLabel onOpen={onOpen} />
                ) : (
                  <SlugTile className="text-xxs p-0.5">{slug}</SlugTile>
                )}
              </li>
            );
          })}
        </ul>
        {(tile.matched ?? 0) > tile.matchedSlugs.length ? (
          <p className="text-muted-foreground mt-2 text-xs">
            {m.trade_more_count({
              count: formatCount((tile.matched ?? 0) - tile.matchedSlugs.length),
            })}
          </p>
        ) : null}
      </PopoverPopup>
    </Popover>
  );
}
