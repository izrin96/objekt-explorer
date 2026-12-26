import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import type { GridObjekt } from "@repo/lib/types/objekt";
import { createFileRoute } from "@tanstack/react-router";

import { PendingStatus } from "@/components/router/pending";
import { CountBar, TotalCount } from "@/components/shared/count-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { useScopedFacets } from "@/features/filters/facets";
import { FilterBar } from "@/features/filters/filter-bar";
import { MemberChips } from "@/features/filters/member-chips";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { filterSearchSchema, pickFilters } from "@/features/filters/search-schema";
import { useResetFilters } from "@/features/filters/use-filters";
import { AddToListProvider } from "@/features/list/add-to-list-dialog";
import { AddToListAction, AddToListMenuItem } from "@/features/list/add-to-list-menu-item";
import { collectionsUrl } from "@/features/objekt/collections-url";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { objektSearchSchema } from "@/features/objekt/drawer/search-schema";
import { useObjektLink } from "@/features/objekt/drawer/use-objekt-link";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { ObjektVirtualGrid } from "@/features/objekt/objekt-virtual-grid";
import { toGridCollections } from "@/features/objekt/queries";
import { SelectBar, SelectModeButton } from "@/features/objekt/select-bar";
import { SkeletonGrid } from "@/features/objekt/skeleton-grid";
import { useCollectionObjekts } from "@/features/objekt/use-collection-objekts";
import { pageHead } from "@/features/og/page-head";
import { ogImage } from "@/features/og/target";
import { useCurrentUser } from "@/features/user/hooks";
import { getCollectionPreview } from "@/lib/functions/collection";
import { generateMetadata } from "@/lib/meta";
import { client, orpc } from "@/lib/orpc";
import { GRID_COLUMNS_MOBILE } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useClearSelectionOnNavigate, useSelection } from "@/stores/selection";

export const Route = createFileRoute("/(container)/")({
  validateSearch: filterSearchSchema.extend(objektSearchSchema.omit({ id: true }).shape),
  loaderDeps: ({ search }) => ({ filtered: Object.keys(pickFilters(search)).length > 0 }),
  loader: async ({ deps, location, context: { queryClient } }) => {
    if (!import.meta.env.SSR) return { lead: [], artist: [], opened: null };
    // from `location`, not `loaderDeps`: opening the drawer must not run this loader again
    const { slug } = objektSearchSchema.parse(location.search);
    const opened = slug ? getCollectionPreview({ data: { slug } }).catch(() => null) : null;
    if (deps.filtered) return { lead: [], artist: [], opened: await opened };
    const artist = await queryClient
      .query({ ...orpc.config.getSelectedArtists.queryOptions(), staleTime: "static" })
      .catch(() => []);
    const { collections } = await client.collections
      .lead({ artist })
      .catch(() => ({ collections: [] }));
    return { lead: collections, artist, opened: await opened };
  },
  head: ({ match, loaderData }) => {
    const artist = match.context.queryClient.getQueryData(
      orpc.config.getSelectedArtists.queryKey(),
    );
    const opened = loaderData?.opened;
    const { meta, links } =
      opened && opened.slug === match.search.slug
        ? generateMetadata({
            title: opened.name,
            social: {
              description: opened.description,
              image: ogImage({ kind: "objekt", slug: opened.slug }),
              url: `/?slug=${encodeURIComponent(opened.slug)}`,
            },
          })
        : pageHead("home");
    return {
      meta,
      links: [
        ...links,
        ...(import.meta.env.SSR && artist
          ? [
              {
                rel: "preload",
                as: "fetch",
                href: collectionsUrl({ artist }),
                crossOrigin: "anonymous" as const,
              },
            ]
          : []),
        ...(loaderData?.lead ?? []).slice(0, GRID_COLUMNS_MOBILE).map((collection) => ({
          rel: "preload",
          as: "image",
          href: collection.thumbnailImage,
          fetchPriority: "high" as const,
        })),
      ],
    };
  },
  component: HomePage,
});

function leadForArtists(
  loaded: { lead: Parameters<typeof toGridCollections>[0]; artist: readonly string[] },
  selected: readonly string[],
) {
  return loaded.artist.join() === selected.join() ? toGridCollections(loaded.lead) : [];
}

function HomePage() {
  const { data: user } = useCurrentUser();
  const { facets, groups } = useScopedFacets();
  const { objekts, filtered, filters, rarityMap, isPending } = useCollectionObjekts();
  const { selectedArtistIds } = useCosmoArtist();
  const lead = leadForArtists(Route.useLoaderData(), selectedArtistIds);
  const reset = useResetFilters();
  const ids = useSelection((s) => s.ids);
  const toggle = useSelection((s) => s.toggle);
  const { active, serial, open, close, changeSerial } = useObjektLink<GridObjekt>(
    [objekts ?? []],
    objekts !== undefined,
  );

  useClearSelectionOnNavigate();

  const renderObjekt = ({ item, rowIndex }: { item: GridObjekt[]; rowIndex: number }) => {
    const objekt = item[0];
    if (!objekt) return null;
    return (
      <ObjektCard
        objekt={objekt}
        selected={ids.has(objekt.id)}
        onToggleSelect={user ? (value) => toggle(value.id) : undefined}
        onOpen={open}
        qty={item.length > 1 ? item.length : undefined}
        priority={rowIndex < 2}
        fetchPriority={rowIndex === 0 ? "high" : undefined}
      >
        {user ? (
          <ObjektCardMenu>
            <AddToListMenuItem objekts={[objekt]} />
          </ObjektCardMenu>
        ) : null}
      </ObjektCard>
    );
  };

  return (
    <AddToListProvider>
      <PageHeader title={m.home_title()} description={m.home_description()} />

      <MemberChips />
      <FilterBar facets={facets} groups={groups} />

      <CountBar aside={user && (isPending || filtered.length > 0) && <SelectModeButton />}>
        {isPending ? (
          <span className="invisible" aria-hidden>
            0
          </span>
        ) : (
          <TotalCount count={filtered.length} />
        )}
      </CountBar>

      {isPending ? (
        <>
          <PendingStatus />
          <SkeletonGrid lead={lead} />
        </>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlassIcon}
          title={m.home_empty_title()}
          hint={m.home_empty_hint()}
          action={<EmptyStateReset onReset={reset} />}
        />
      ) : (
        <ObjektVirtualGrid
          objekts={filtered}
          filters={filters}
          rarityMap={rarityMap}
          renderItem={renderObjekt}
        />
      )}

      {user && (
        <SelectBar objekts={filtered}>
          <AddToListAction objekts={filtered} />
        </SelectBar>
      )}
      <ObjektDrawer
        objekt={active}
        serial={serial}
        onSerialChange={changeSerial}
        onClose={close}
        selectable={Boolean(user)}
        menu={user && active ? <AddToListMenuItem objekts={[active]} /> : undefined}
      />
    </AddToListProvider>
  );
}
