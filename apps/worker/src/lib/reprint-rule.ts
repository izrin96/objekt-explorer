import { DAY_MS, HOUR_MS, MINUTE_MS } from "@repo/api/lib/time";
import { getCollectionEdition } from "@repo/lib/collection-edition";
import { REPRINT_2026 } from "@repo/lib/reprint";
import { pairSpins, type SpinEvent, type SpinMint } from "@repo/lib/spin-pairing";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { chunks } from "./array";

const OPENING_2026 = Date.parse(REPRINT_2026.opensAt);
const ARTISTS_2026: ValidObjekt["artist"][] = [...REPRINT_2026.artists];
const SEASONS_2026: string[] = [...REPRINT_2026.seasons];
const CLOSING_2026 = OPENING_2026 + SEASONS_2026.length * DAY_MS;
const LATE_DELIVERY_MS = HOUR_MS;
/** How long after the whole sale's end an objekt paid with COMO is still taken for a late purchase. */
const LATE_PURCHASE_MS = 7 * DAY_MS;

export const REPRINT_SALES = ARTISTS_2026.flatMap((artist) =>
  SEASONS_2026.map((season, day) => ({
    artist,
    class: "First",
    seasons: [season],
    from: OPENING_2026 + day * DAY_MS,
    until: OPENING_2026 + (day + 1) * DAY_MS + LATE_DELIVERY_MS,
    lateUntil: CLOSING_2026 + LATE_PURCHASE_MS,
  })).concat({
    artist,
    class: "Double",
    seasons: SEASONS_2026,
    from: OPENING_2026,
    until: CLOSING_2026 + LATE_DELIVERY_MS,
    lateUntil: CLOSING_2026 + LATE_PURCHASE_MS,
  }),
);

export const COSMO_REPRINT_VARIANT = "REPRINT";

export const REPRINTS_FROM = Math.min(...REPRINT_SALES.map((sale) => sale.from));

/** A spin gives, and a grid makes, an objekt of the season put in, so no other season can hold one. */
export const REPRINT_SEASONS = REPRINT_SALES.flatMap(({ artist, seasons }) =>
  seasons.map((season) => ({ artist, season })),
);

export const SOLD_CLASSES = new Set(REPRINT_SALES.map((sale) => sale.class));

/** The longest wait seen between a lock and its Special was 72 seconds. */
export const GRID_WINDOW_MS = 2 * MINUTE_MS;
export const LATE_SPIN_MS = HOUR_MS;
const GRID_SIZE: Record<number, number> = { 1: 8, 2: 8, 3: 4 };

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
  /** in the order the chain's calls name them */
  locks: Lock[];
  /** by token id: whether COMO came with the mint; only the `unexplained` ones need it */
  paid: ReadonlyMap<string, boolean>;
  knownReprints: ReadonlySet<string>;
  cosmo: ReadonlyMap<string, boolean>;
};

const byTime = <T extends { at: number; id: string }>(a: T, b: T) =>
  a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const inReprintSeason = (mint: ReprintMint) =>
  mint.onOffline === "online" &&
  REPRINT_SEASONS.some((s) => s.artist === mint.artist && s.season === mint.season);

const soldAsReprint = (mint: ReprintMint, end: "until" | "lateUntil" = "until") =>
  REPRINT_SALES.some(
    (sale) =>
      sale.artist === mint.artist &&
      sale.seasons.includes(mint.season) &&
      sale.class === mint.class &&
      mint.at >= sale.from &&
      mint.at < sale[end],
  );

const isGridMade = (mint: ReprintMint) => mint.class === "Special" && mint.onOffline === "online";

export function gridKey(objekt: Kind & { season: string }, owner: string) {
  const edition = getCollectionEdition(objekt);
  if (edition === null) return null;
  return [owner.toLowerCase(), objekt.artist, objekt.season, objekt.member, edition].join("|");
}

/**
 * The grids one transaction locked for one person and edition. The calls name each grid's copies one
 * after another. When a copy is missing nothing says which went together, so each stands alone.
 */
function splitGrids(copies: Lock[], size: number) {
  const numberOf = (lock: Lock) => Number.parseInt(lock.collectionNo);
  const count = Math.max(...[...Map.groupBy(copies, numberOf).values()].map((same) => same.length));
  const parts = chunks(copies, size);
  const isClear = count === 1 || parts.every((part) => new Set(part.map(numberOf)).size === size);
  const grids = isClear ? parts : copies.map((lock) => [lock]);
  return { count, grids: grids.map((grid) => grid.map((lock) => lock.tokenId)) };
}

type LockedTogether = { at: number; id: string; grids: string[][] };

/** Pairs both in time order for the smallest sum of gaps, where going without costs a whole window. */
function pairInOrder(mints: ReprintMint[], locks: LockedTogether[]) {
  const gap = (i: number, j: number) => Math.abs(locks[j]!.at - mints[i]!.at);
  const cost = [Array<number>(locks.length + 1).fill(0)];
  for (let i = 0; i < mints.length; i++) {
    const row = [cost[i]![0]! + GRID_WINDOW_MS];
    for (let j = 0; j < locks.length; j++) {
      row.push(Math.min(cost[i]![j + 1]! + GRID_WINDOW_MS, row[j]!, cost[i]![j]! + gap(i, j)));
    }
    cost.push(row);
  }

  const pairs: [ReprintMint, LockedTogether][] = [];
  let i = mints.length;
  let j = locks.length;
  while (i > 0 && j > 0) {
    if (cost[i]![j] === cost[i - 1]![j]! + GRID_WINDOW_MS) i--;
    else if (cost[i]![j] === cost[i]![j - 1]) j--;
    else pairs.push([mints[--i]!, locks[--j]!]);
  }
  return pairs;
}

/**
 * By mint id, the grids a Special may have come from: all those its transaction locked, less any
 * with a copy that did not exist yet.
 */
export function matchGrids(mints: ReprintMint[], locks: Lock[]) {
  const specialsOf = Map.groupBy(mints.filter(isGridMade), (mint) => gridKey(mint, mint.address));
  const locksOf = Map.groupBy(
    locks.filter((lock) => lock.class === "First"),
    (lock) => gridKey(lock, lock.owner),
  );
  const mintedAt = new Map(mints.map((mint) => [mint.tokenId, mint.at]));
  const matched = new Map<string, string[][]>();
  for (const [key, specials] of specialsOf) {
    const copies = locksOf.get(key);
    if (key === null || !copies) continue;
    const size = GRID_SIZE[getCollectionEdition(copies[0]!)!]!;
    const slots = [...Map.groupBy(copies, (lock) => lock.tx)].flatMap(([id, together]) => {
      const { count, grids } = splitGrids(together, size);
      return Array<LockedTogether>(count).fill({ at: together[0]!.at, id, grids });
    });
    for (const [mint, lock] of pairInOrder(specials.toSorted(byTime), slots.toSorted(byTime))) {
      const existed = (tokenId: string) => (mintedAt.get(tokenId) ?? 0) <= mint.at;
      matched.set(
        mint.id,
        lock.grids.filter((grid) => grid.every(existed)),
      );
    }
  }
  return matched;
}

type Events = Pick<Facts, "mints" | "spins" | "locks">;

const arrival = (mint: ReprintMint) => `${mint.address}|${mint.tx}`;

function explain({ mints, spins, locks }: Events) {
  const grids = matchGrids(mints, locks);
  // no spin gives a Double, so what came with one was bought too
  const withDouble = new Set(mints.filter((mint) => mint.class === "Double").map(arrival));
  // a grid's lock is surer than a spin some minutes before, which then keeps its own result
  const maySpin = mints.filter((mint) => !grids.has(mint.id) && !withDouble.has(arrival(mint)));
  const spinOf = new Map(
    [...pairSpins(spins, maySpin)].map(([spinId, mintId]) => [mintId, spinId]),
  );
  return { grids, spinOf };
}

const isUnexplained = (mint: ReprintMint, spinOf: ReadonlyMap<string, string>) =>
  inReprintSeason(mint) &&
  SOLD_CLASSES.has(mint.class) &&
  !spinOf.has(mint.id) &&
  !soldAsReprint(mint);

/** The First and Double neither a spin nor their own sale explains; only their receipt can tell. */
export function unexplained(events: Events, from: number, to: number) {
  const { spinOf } = explain(events);
  return events.mints.filter(
    (mint) => mint.at >= from && mint.at < to && isUnexplained(mint, spinOf),
  );
}

/** A mint without COMO was spun: it takes the latest spin of the hour before that has no result. */
function pairLateSpins({ mints, spins, paid }: Facts, spinOf: Map<string, string>) {
  const used = new Set(spinOf.values());
  const latestFirst = spins.toSorted(byTime).toReversed();
  for (const mint of mints.toSorted(byTime)) {
    if (paid.get(mint.tokenId) !== false || !isUnexplained(mint, spinOf)) continue;
    const spin = latestFirst.find(
      (event) =>
        event.address === mint.address &&
        event.artist === mint.artist &&
        event.season === mint.season &&
        event.at <= mint.at &&
        mint.at - event.at <= LATE_SPIN_MS &&
        !used.has(event.id),
    );
    if (!spin) continue;
    used.add(spin.id);
    spinOf.set(mint.id, spin.id);
  }
}

/** An objekt depends only on ones minted before it, so one pass in mint order settles chains. */
export function decideReprints(facts: Facts, from: number, to: number) {
  const { mints, spins, paid, knownReprints, cosmo } = facts;
  const { grids, spinOf } = explain(facts);
  pairLateSpins(facts, spinOf);
  const tokenOf = new Map(spins.map((spin) => [spin.id, spin.tokenId]));
  const reprints = new Set(knownReprints);

  const own = (mint: ReprintMint): Pick<Decision, "reprint" | "way"> => {
    const spinId = spinOf.get(mint.id);
    if (spinId !== undefined) return { reprint: reprints.has(tokenOf.get(spinId)!), way: "spin" };
    if (soldAsReprint(mint)) return { reprint: true, way: "sale" };
    if (isGridMade(mint)) {
      const answers = new Set(
        grids.get(mint.id)?.map((grid) => grid.some((tokenId) => reprints.has(tokenId))),
      );
      return answers.size === 1
        ? { reprint: answers.has(true), way: "grid" }
        : { reprint: null, way: null };
    }
    if (!SOLD_CLASSES.has(mint.class)) return { reprint: false, way: null };
    const bought = paid.get(mint.tokenId);
    if (bought === undefined) return { reprint: null, way: null };
    return bought && soldAsReprint(mint, "lateUntil")
      ? { reprint: true, way: "sale" }
      : { reprint: false, way: null };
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
