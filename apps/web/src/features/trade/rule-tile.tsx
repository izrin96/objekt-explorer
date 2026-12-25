import type { ValidObjekt } from "@repo/lib/types/objekt";

import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { RatioChip } from "@/features/list/ratio-chip";
import { RuleFace } from "@/features/list/rules/rule-face";
import { useRuleFaceText } from "@/features/list/rules/use-rule-face-text";
import { useRuleText } from "@/features/list/rules/words";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { RING, SlugTile } from "@/features/objekt/thumb-grid";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { PostSideData } from "./post-types";

type RuleTileData = PostSideData["rules"][number];

export function RuleTiles({
  tiles,
  collections,
  onOpen,
  owner = false,
  sideMatched,
}: {
  tiles: readonly RuleTileData[];
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: (objekt: ValidObjekt) => void;
  owner?: boolean;
  sideMatched?: number;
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
          <RuleTile
            tile={tile}
            collections={collections}
            onOpen={onOpen}
            owner={owner}
            sideMatched={sideMatched}
          />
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
  sideMatched,
}: {
  tile: RuleTileData;
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: (objekt: ValidObjekt) => void;
  owner: boolean;
  sideMatched: number | undefined;
}) {
  const ruleText = useRuleText();
  const text = useRuleFaceText()(tile.rule, {
    total: tile.total,
    matched: tile.matched ?? 0,
    sideMatched,
  });
  const face = (
    <RuleFace
      text={text}
      samples={tile.samples.map((slug) => collections[slug])}
      frontClassName={text.viewerHasSome ? RING : undefined}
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
