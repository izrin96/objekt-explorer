import { type ReactNode, useEffect, useMemo, useRef } from "react";

import { useSelectedArtists } from "@/features/artist/use-selected-artists";
import { ActiveChips } from "@/features/filters/active-chips";
import { ExtraFacetControls, FacetControls } from "@/features/filters/facet-controls";
import { type ExtraFacet, FACET_KEYS, facetValues, NO_EXTRAS } from "@/features/filters/facet-keys";
import { useDeclaredFacets, useFacetParity } from "@/features/filters/facet-parity";
import { useScopedFacets } from "@/features/filters/facets";
import { FilterSheet } from "@/features/filters/filter-sheet";
import { offersVersion } from "@/features/filters/offers-version";
import { ResetButton } from "@/features/filters/reset-button";
import { type ActiveChip, useActiveChips } from "@/features/filters/use-active-chips";
import { useCanonicalFilters, useSetFacet, useSetFilters } from "@/features/filters/use-filters";
import { VersionFilter } from "@/features/filters/version-filter";
import { focusIfLost } from "@/lib/a11y";
import { m } from "@/paraglide/messages";

import type { FeedSearch } from "./browse-search";

export function BrowseFilters({
  search,
  slugName,
  filtering,
  onClearSlug,
  onReset,
  postType,
  matching,
  comparedLine,
}: {
  search: FeedSearch;
  slugName: string | undefined;
  filtering: boolean;
  onClearSlug: () => void;
  onReset: () => void;
  postType: ReactNode;
  matching?: ReactNode;
  comparedLine?: ReactNode;
}) {
  const { facets, groups } = useScopedFacets();
  const filters = useCanonicalFilters();
  const setFilters = useSetFilters();
  const chips = useActiveChips({
    only: [...(search.slug ? FACET_KEYS.filter((key) => key !== "artist") : FACET_KEYS), "version"],
  });
  const { data: selected } = useSelectedArtists();
  const offered = search.slug !== undefined || offersVersion(selected, search.version);
  const chosen = search.version !== undefined;
  const extras = useMemo<readonly ExtraFacet[]>(
    () => (offered ? [{ key: "version", active: chosen, Control: VersionFilter }] : NO_EXTRAS),
    [offered, chosen],
  );
  const declaredKeys = useMemo(
    () => [...FACET_KEYS, ...extras.map((extra) => extra.key)],
    [extras],
  );

  const setFacet = useSetFacet();
  const values = facetValues(filters);

  useDeclaredFacets("inline", declaredKeys);
  useFacetParity();

  const row = useRef<HTMLDivElement>(null);
  const resetPressed = useRef(false);
  // the press removes the button, so focus can only move once it has gone
  useEffect(() => {
    if (filtering || !resetPressed.current) return;
    resetPressed.current = false;
    focusIfLost(() =>
      // the Filters button is first, and hidden from `md` up
      [...row.current!.querySelectorAll("button")].find((el) => el.getClientRects().length > 0),
    );
  }, [filtering]);

  const slugChip: ActiveChip[] =
    search.slug && slugName
      ? [
          {
            key: "slug",
            label: `${m.trade_collection_chip()}: ${slugName}`,
            name: m.trade_collection_chip(),
            value: slugName,
            mono: slugName === search.slug,
            remove: {},
          },
        ]
      : [];

  return (
    <>
      <div ref={row} className="flex flex-wrap items-center gap-2">
        <FilterSheet
          facets={facets}
          groups={groups}
          values={values}
          onChange={setFacet}
          extras={extras}
          onReset={onReset}
          resetDisabled={!filtering}
        />
        <FacetControls
          surface="inline"
          facets={facets}
          groups={groups}
          values={values}
          onChange={setFacet}
        />
        <ExtraFacetControls surface="inline" extras={extras} />
        {postType}
        {matching ? (
          <>
            <span aria-hidden className="bg-border h-5 w-px max-md:hidden" />
            {matching}
          </>
        ) : null}
        {filtering ? (
          <ResetButton
            disabled={false}
            onReset={() => {
              resetPressed.current = true;
              onReset();
            }}
          />
        ) : null}
      </div>

      {comparedLine}

      <ActiveChips
        chips={[...slugChip, ...chips]}
        onRemove={(chip) => (chip.key === "slug" ? onClearSlug() : setFilters(chip.remove))}
      />
    </>
  );
}
