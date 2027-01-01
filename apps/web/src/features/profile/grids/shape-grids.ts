import { GRID_NUMBERS, type GridEdition, gridReward, gridSlot } from "@repo/lib/grid";
import { canBeReprint, copyVersion, type ObjektVersion, UNDECIDED_MS } from "@repo/lib/reprint";
import type { OwnedObjekt, ValidObjekt } from "@repo/lib/types/objekt";

type CatalogueObjekt = Pick<
  ValidObjekt,
  "slug" | "artist" | "season" | "member" | "collectionNo" | "class" | "onOffline"
>;

export type GridCopy = Pick<
  OwnedObjekt,
  "slug" | "tokenId" | "transferable" | "reprint" | "mintedAt"
>;

/** The owner's trades in progress, as they touch one profile. */
export type GridLegs = {
  giving: {
    tokenIds: readonly string[];
    anyCopy: readonly { slug: string; count: number }[];
  };
  /** one row per copy on the way */
  coming: readonly { slug: string; version: ObjektVersion | null }[];
};

const countBySlug = (rows: readonly { slug: string; count?: number }[]) => {
  const counts = new Map<string, number>();
  for (const { slug, count = 1 } of rows) counts.set(slug, (counts.get(slug) ?? 0) + count);
  return counts;
};

const holdsFewer = (before: Map<string, number>, after: Map<string, number>) =>
  [...before].some(([slug, count]) => (after.get(slug) ?? 0) < count);

/**
 * Whether a leg counted with `before` is gone from `after`. Its copy has moved, or is about to, so
 * copies read earlier can't be counted with `after`.
 */
export function legWent(before: GridLegs, after: GridLegs) {
  const named = new Set(after.giving.tokenIds);
  return (
    before.giving.tokenIds.some((id) => !named.has(id)) ||
    holdsFewer(countBySlug(before.giving.anyCopy), countBySlug(after.giving.anyCopy)) ||
    holdsFewer(countBySlug(before.coming), countBySlug(after.coming))
  );
}

/**
 * The legs for copies read before a leg of `before` went. Everything given in either counts, since
 * any of it may still be among those copies. Only what is coming in `after` does: a leg that ended
 * may have put its copy among them already.
 */
export function mergeLegs(before: GridLegs, after: GridLegs): GridLegs {
  const anyCopy = countBySlug(before.giving.anyCopy);
  for (const [slug, count] of countBySlug(after.giving.anyCopy)) {
    anyCopy.set(slug, Math.max(count, anyCopy.get(slug) ?? 0));
  }
  return {
    giving: {
      tokenIds: [...new Set([...before.giving.tokenIds, ...after.giving.tokenIds])],
      anyCopy: Array.from(anyCopy, ([slug, count]) => ({ slug, count })),
    },
    coming: after.coming,
  };
}

export type GridNumber<C> = {
  number: number;
  /** the collection to want and to open; a number may exist only as a physical card */
  online?: C;
  /** the physical collection, the one the profile holds where it holds any */
  physical?: C;
  /** copies that count, RS included */
  usable: number;
  /** those of `usable` locked on the site */
  locked: number;
  /** those of `usable` known to be originals: what counts with RS left out */
  originals: number;
  originalsLocked: number;
  /** how many of `usable` are RS, are physical cards, and how many copies a trade holds */
  reprints: number;
  physicalCount: number;
  inTrade: number;
  coming: number;
  comingOriginals: number;
};

export type Grid<C> = {
  /** stable, for the address */
  key: string;
  season: string;
  member: string;
  /** null for idntt, which names no editions */
  edition: GridEdition | null;
  numbers: GridNumber<C>[];
  /** the Specials the grid gives, by number; `held` counts every copy, sendable or not */
  specials: { objekt: C; held: number }[];
};

function emptyNumber<C>(number: number): GridNumber<C> {
  return {
    number,
    usable: 0,
    locked: 0,
    originals: 0,
    originalsLocked: 0,
    reprints: 0,
    physicalCount: 0,
    inTrade: 0,
    coming: 0,
    comingOriginals: 0,
  };
}

type Tally<C> = {
  objekt: C;
  number: GridNumber<C>;
  reprintable: boolean;
  usable: number;
  locked: number;
  originals: number;
  originalsLocked: number;
  reprints: number;
  named: number;
};

/** Every grid whose numbers all exist in the catalogue, counted with RS and without. */
export function buildGrids<C extends CatalogueObjekt>(
  catalogue: readonly C[],
  copies: readonly GridCopy[],
  locks: ReadonlySet<string>,
  legs: GridLegs,
  now: number = Date.now(),
): Grid<C>[] {
  const grids = new Map<string, Grid<C>>();
  // by slug, since a trade promising any copy names one collection of a number
  const tallies = new Map<string, Tally<C>>();
  const specials = new Map<string, Grid<C>["specials"][number]>();

  const gridOf = ({ artist, season, member }: C, edition: GridEdition) => {
    const key = `${artist}|${season}|${member}|${edition}`;
    let grid = grids.get(key);
    if (!grid) {
      grid = {
        key,
        season,
        member,
        edition: artist === "idntt" ? null : edition,
        numbers: GRID_NUMBERS[edition].map((number) => emptyNumber<C>(number)),
        specials: [],
      };
      grids.set(key, grid);
    }
    return grid;
  };

  for (const objekt of catalogue) {
    const slot = gridSlot(objekt);
    if (slot) {
      const number = gridOf(objekt, slot.edition).numbers[
        GRID_NUMBERS[slot.edition].indexOf(slot.number)
      ]!;
      if (objekt.onOffline === "online") number.online = objekt;
      else number.physical ??= objekt;
      tallies.set(objekt.slug, {
        objekt,
        number,
        reprintable: canBeReprint(objekt),
        usable: 0,
        locked: 0,
        originals: 0,
        originalsLocked: 0,
        reprints: 0,
        named: 0,
      });
      continue;
    }
    const reward = gridReward(objekt);
    if (reward) {
      const special = { objekt, held: 0 };
      gridOf(objekt, reward).specials.push(special);
      specials.set(objekt.slug, special);
    }
  }

  const promised = new Set(legs.giving.tokenIds);
  const undecidedSince = now - UNDECIDED_MS;
  for (const copy of copies) {
    const tally = tallies.get(copy.slug);
    if (!tally) {
      const special = specials.get(copy.slug);
      if (special) special.held += 1;
      continue;
    }
    if (tally.objekt.onOffline === "offline") tally.number.physical = tally.objekt;
    if (promised.has(copy.tokenId)) {
      tally.named += 1;
      continue;
    }
    if (!copy.transferable) continue;
    const reprint = copy.reprint ?? false;
    const original =
      !tally.reprintable ||
      copyVersion({ reprint, mintedAt: copy.mintedAt }, undecidedSince) === "original";
    const locked = locks.has(copy.tokenId);
    tally.usable += 1;
    if (reprint) tally.reprints += 1;
    if (original) tally.originals += 1;
    if (locked) tally.locked += 1;
    if (locked && original) tally.originalsLocked += 1;
  }

  const anyCopy = countBySlug(legs.giving.anyCopy);

  for (const [slug, tally] of tallies) {
    const { number } = tally;
    const promise = anyCopy.get(slug) ?? 0;
    const taken = Math.min(promise, tally.usable);
    const usable = tally.usable - taken;
    // in full: nobody knows which copy will be sent, so any of them may be the original
    const originals = Math.max(0, tally.originals - promise);
    number.usable += usable;
    number.locked += Math.min(tally.locked, usable);
    number.originals += originals;
    number.originalsLocked += Math.min(tally.originalsLocked, originals);
    number.reprints += Math.min(tally.reprints, usable);
    number.inTrade += tally.named + taken;
    if (tally.objekt.onOffline === "offline") number.physicalCount += usable;
  }

  for (const { slug, version } of legs.coming) {
    const tally = tallies.get(slug);
    if (!tally) continue;
    tally.number.coming += 1;
    if (!tally.reprintable || version === "original") tally.number.comingOriginals += 1;
  }

  const listed = [...grids.values()].filter((grid) =>
    grid.numbers.every((number) => number.online || number.physical),
  );
  for (const grid of listed) {
    grid.specials.sort((a, b) => a.objekt.collectionNo.localeCompare(b.objekt.collectionNo));
  }
  return listed;
}

const countOf = (number: GridNumber<unknown>, leaveRsOut: boolean) =>
  leaveRsOut ? number.originals : number.usable;

const readyOf = (grid: Grid<unknown>, leaveRsOut: boolean) =>
  Math.min(...grid.numbers.map((number) => countOf(number, leaveRsOut)));

/** How far above what is ready a plan may go: the most a want can hold. */
const PLAN_AHEAD = 20;

/**
 * One grid at a plan, which starts at one more than is ready. `needsRs` says completing all that is
 * ready takes a copy marked RS: `originalsReady` under `ready` alone can also mean a copy is too
 * new to have a mark. `numbers` are in the grid's order.
 */
export function planGrid<C>(grid: Grid<C>, leaveRsOut: boolean, wanted?: number) {
  const ready = readyOf(grid, leaveRsOut);
  const maxPlan = ready + PLAN_AHEAD;
  const plan = Math.min(Math.max(wanted ?? ready + 1, 1), maxPlan);
  const numbers = grid.numbers.map((number) => {
    const count = countOf(number, leaveRsOut);
    const locked = leaveRsOut ? number.originalsLocked : number.locked;
    const coming = leaveRsOut ? number.comingOriginals : number.coming;
    const missing = Math.max(0, plan - count);
    return Object.assign({}, number, {
      count,
      locked,
      coming,
      missing,
      // locked copies fill the planned grids first
      spare: Math.max(0, count - Math.max(plan, locked)),
      ask: Math.max(0, missing - coming),
    });
  });
  const needsRs =
    !leaveRsOut && ready > Math.min(...grid.numbers.map((n) => n.usable - n.reprints));
  return { ready, originalsReady: readyOf(grid, true), needsRs, plan, maxPlan, numbers };
}

type GridRow<C> = {
  grid: Grid<C>;
  ready: number;
  /** how many numbers the next grid lacks */
  missing: number;
};

/**
 * The list's three parts, easiest first: ready, not ready, and those with nothing usable,
 * which stay behind Show. No plan is read, so changing one never moves a row.
 */
export function listGrids<C>(
  grids: readonly Grid<C>[],
  leaveRsOut: boolean,
  compare: {
    compareNewestSeason: (a: string, b: string) => number;
    compareMember: (a: string, b: string) => number;
  },
) {
  const rows = grids.map((grid): GridRow<C> => {
    const ready = readyOf(grid, leaveRsOut);
    const missing = grid.numbers.filter((n) => countOf(n, leaveRsOut) === ready).length;
    return { grid, ready, missing };
  });
  rows.sort(
    (a, b) =>
      b.ready - a.ready ||
      (a.ready === 0 ? a.missing - b.missing : 0) ||
      compare.compareNewestSeason(a.grid.season, b.grid.season) ||
      compare.compareMember(a.grid.member, b.grid.member) ||
      (a.grid.edition ?? 0) - (b.grid.edition ?? 0),
  );
  const isUnused = ({ grid }: GridRow<C>) =>
    grid.numbers.every((number) => countOf(number, leaveRsOut) === 0);
  return {
    ready: rows.filter((row) => row.ready > 0),
    notReady: rows.filter((row) => row.ready === 0 && !isUnused(row)),
    unused: rows.filter(isUnused),
  };
}
