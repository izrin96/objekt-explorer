import { DAY_MS, HOUR_MS } from "@repo/api/lib/time";
import { getCollectionEdition } from "@repo/lib/collection-edition";
import { REPRINT_2026 } from "@repo/lib/reprint";
import { pairSpins, type SpinEvent, type SpinMint } from "@repo/lib/spin-pairing";
import type { ValidObjekt } from "@repo/lib/types/objekt";

const OPENING_2026 = Date.parse("2026-12-27T15:00:00Z");
const ARTISTS_2026: ValidObjekt["artist"][] = [...REPRINT_2026.artists];
const SEASONS_2026: string[] = [...REPRINT_2026.seasons];
const LATE_DELIVERY_MS = HOUR_MS;

export const REPRINT_SALES = ARTISTS_2026.flatMap((artist) =>
  SEASONS_2026.map((season, day) => ({
    artist,
    class: "First",
    seasons: [season],
    from: OPENING_2026 + day * DAY_MS,
    until: OPENING_2026 + (day + 1) * DAY_MS + LATE_DELIVERY_MS,
  })).concat({
    artist,
    class: "Double",
    seasons: SEASONS_2026,
    from: OPENING_2026,
    until: OPENING_2026 + SEASONS_2026.length * DAY_MS + LATE_DELIVERY_MS,
  }),
);

export const COSMO_REPRINT_VARIANT = "REPRINT";

export const REPRINTS_FROM = Math.min(...REPRINT_SALES.map((sale) => sale.from));

/** A spin gives, and a grid makes, an objekt of the season put in, so no other season can hold one. */
export const REPRINT_SEASONS = REPRINT_SALES.flatMap(({ artist, seasons }) =>
  seasons.map((season) => ({ artist, season })),
);

export const GRID_WINDOW_MS = 60 * 1000;

type Kind = Pick<ValidObjekt, "artist" | "class" | "collectionNo" | "onOffline"> & {
  member: string;
};

export type ReprintMint = SpinMint & Kind & { tokenId: string };
export type ReprintSpin = SpinEvent & { tokenId: string };
export type Lock = Kind & {
  tokenId: string;
  tx: string;
  at: number;
  owner: string;
  season: string;
};

export type Way = "sale" | "spin" | "grid";
export type Decision = {
  mint: ReprintMint;
  reprint: boolean | null;
  way: Way | null;
  cosmo: boolean | null;
};

export type Facts = {
  mints: ReprintMint[];
  spins: ReprintSpin[];
  locks: Lock[];
  knownReprints: ReadonlySet<string>;
  cosmo: ReadonlyMap<string, boolean>;
};

const byTime = <T extends { at: number; id: string }>(a: T, b: T) =>
  a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const inReprintSeason = (mint: ReprintMint) =>
  mint.onOffline === "online" &&
  REPRINT_SEASONS.some((s) => s.artist === mint.artist && s.season === mint.season);

const soldAsReprint = (mint: ReprintMint) =>
  REPRINT_SALES.some(
    (sale) =>
      sale.artist === mint.artist &&
      sale.seasons.includes(mint.season) &&
      sale.class === mint.class &&
      mint.at >= sale.from &&
      mint.at < sale.until,
  );

const isGridMade = (mint: ReprintMint) => mint.class === "Special" && mint.onOffline === "online";

export function gridKey(objekt: Kind & { season: string }, owner: string) {
  const edition = getCollectionEdition(objekt);
  if (edition === null) return null;
  return [owner.toLowerCase(), objekt.artist, objekt.season, objekt.member, edition].join("|");
}

export function matchGrids(mints: ReprintMint[], locks: Lock[]) {
  const locksOf = new Map<string, { at: number; id: string; tokenIds: string[] }[]>();
  const byGrid = Map.groupBy(locks, (lock) => {
    const key = lock.class === "First" ? gridKey(lock, lock.owner) : null;
    return key && `${key}\n${lock.tx}`;
  });
  for (const [grid, together] of byGrid) {
    if (!grid) continue;
    const [key, id] = grid.split("\n") as [string, string];
    const entry = { at: together[0]!.at, id, tokenIds: together.map((lock) => lock.tokenId) };
    locksOf.set(key, [...(locksOf.get(key) ?? []), entry]);
  }
  for (const queue of locksOf.values()) queue.sort(byTime);

  const grids = new Map<string, string[]>();
  for (const mint of mints.filter(isGridMade).toSorted(byTime)) {
    const queue = locksOf.get(gridKey(mint, mint.address) ?? "") ?? [];
    const index = queue.findIndex((lock) => Math.abs(lock.at - mint.at) <= GRID_WINDOW_MS);
    if (index === -1) continue;
    grids.set(mint.id, queue[index]!.tokenIds);
    queue.splice(0, index + 1);
  }
  return grids;
}

/** An objekt depends only on ones minted before it, so one pass in mint order settles chains. */
export function decideReprints(
  { mints, spins, locks, knownReprints, cosmo }: Facts,
  from: number,
  to: number,
) {
  const grids = matchGrids(mints, locks);
  const tokenOf = new Map(spins.map((spin) => [spin.id, spin.tokenId]));
  // a grid's lock is surer than a spin some minutes before, which then keeps its own result
  const notGridded = mints.filter((mint) => !grids.has(mint.id));
  const spunFor = new Map(
    [...pairSpins(spins, notGridded)].map(([spinId, mintId]) => [mintId, tokenOf.get(spinId)!]),
  );
  const reprints = new Set(knownReprints);

  const own = (mint: ReprintMint): Pick<Decision, "reprint" | "way"> => {
    const spun = spunFor.get(mint.id);
    if (spun !== undefined) return { reprint: reprints.has(spun), way: "spin" };
    if (soldAsReprint(mint)) return { reprint: true, way: "sale" };
    if (!isGridMade(mint)) return { reprint: false, way: null };
    const locked = grids.get(mint.id);
    return locked
      ? { reprint: locked.some((tokenId) => reprints.has(tokenId)), way: "grid" }
      : { reprint: null, way: null };
  };

  const decisions: Decision[] = [];
  const span = mints.filter((mint) => mint.at >= from && mint.at < to && inReprintSeason(mint));
  for (const mint of span.toSorted(byTime)) {
    const answer = own(mint);
    const cosmoSays = cosmo.get(mint.tokenId) ?? null;
    if (cosmoSays ?? answer.reprint) reprints.add(mint.tokenId);
    else reprints.delete(mint.tokenId);
    decisions.push({ mint, ...answer, cosmo: cosmoSays });
  }
  return decisions;
}

export type Stored = { variant: "reprint" | "original"; source: Way | "cosmo" };

export function planWrites(
  decisions: Decision[],
  stored: ReadonlyMap<string, Stored>,
  answeredNow: ReadonlySet<string>,
) {
  const upserts: (Stored & { tokenId: string })[] = [];
  const deletes: string[] = [];
  let disagreed = 0;
  for (const { mint, reprint, way, cosmo } of decisions) {
    const { tokenId } = mint;
    const row = stored.get(tokenId);
    const isNews = row?.source !== "cosmo" || answeredNow.has(tokenId);
    if (isNews && cosmo !== null && reprint !== null && cosmo !== reprint) disagreed++;
    if (cosmo === null && row?.source === "cosmo") continue;
    const next = wanted(reprint, way, cosmo);
    if (next === null) {
      if (row) deletes.push(tokenId);
    } else if (row?.variant !== next.variant || row.source !== next.source) {
      upserts.push({ tokenId, ...next });
    }
  }
  return { upserts, deletes, disagreed };
}

/** The rows Cosmo's new answers change, whether or not the rule ever looks at those objekts. */
export function planAnswers(
  answers: ReadonlyMap<string, boolean>,
  stored: ReadonlyMap<string, Stored>,
) {
  const upserts: (Stored & { tokenId: string })[] = [];
  for (const [tokenId, reprint] of answers) {
    const row = stored.get(tokenId);
    const next = wanted(row?.variant === "reprint", null, reprint);
    if (next && (row?.variant !== next.variant || row.source !== next.source)) {
      upserts.push({ tokenId, ...next });
    }
  }
  const changed = upserts.filter((row) => stored.get(row.tokenId)?.variant !== row.variant);
  return { upserts, changed: changed.map((row) => row.tokenId) };
}

function wanted(reprint: boolean | null, way: Way | null, cosmo: boolean | null): Stored | null {
  if (cosmo !== null) {
    if (cosmo) return { variant: "reprint", source: "cosmo" };
    return reprint ? { variant: "original", source: "cosmo" } : null;
  }
  return reprint && way ? { variant: "reprint", source: way } : null;
}
