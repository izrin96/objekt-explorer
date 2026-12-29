/**
 * On an unbound sale list a collection has two sides: `reprint` rows, and the rest (`original` and
 * no version). A write gives every row of a side one ask; rows from before versions may differ.
 * Here because the web's import guard (`vite.config.ts`) keeps `@repo/api/lib` out of the browser.
 */
import type { ObjektVersion } from "./reprint";

export type Ask = { price: number | null; isQyop: boolean; note: string | null };

/** A part left out or blank says nothing. */
export type GivenAsk = { price?: number | null; isQyop?: boolean; note?: string | null };

export type VersionRow = Ask & { id: number; slug: string; version: ObjektVersion | null };

export type VersionAdd = GivenAsk & { slug: string; version: ObjektVersion | null };

export type NewVersionRow = Ask & { slug: string; version: ObjektVersion | null };

/** `original` also marks the side's rows that have no version as Original. */
export type SideAsk = Ask & { slug: string; reprint: boolean; original: boolean };

export type VersionBoxes = { original: GivenAsk | null; reprint: GivenAsk | null };

const BLANK: Ask = { price: null, isQyop: false, note: null };

export const isReprintRow = (row: { version?: ObjektVersion | null }) => row.version === "reprint";

const pricePart = ({ price, isQyop }: GivenAsk) => {
  if (isQyop) return { price: null, isQyop: true };
  return price ? { price, isQyop: false } : null;
};

const notePart = ({ note }: GivenAsk) => {
  const text = note?.trim();
  return text ? { note: text } : null;
};

const isFilled = (given: GivenAsk) => pricePart(given) !== null || notePart(given) !== null;

function newestAsk(held: readonly VersionRow[]): Ask {
  const newest = held.reduce<VersionRow | undefined>(
    (latest, row) => (latest && latest.id > row.id ? latest : row),
    undefined,
  );
  return newest ? { price: newest.price, isQyop: newest.isQyop, note: newest.note } : BLANK;
}

// the column is `real`, so a stored price is the float32 nearest to what was typed
const samePrice = (a: Omit<Ask, "note">, b: Omit<Ask, "note">) =>
  a.isQyop === b.isQyop && Math.fround(a.price ?? 0) === Math.fround(b.price ?? 0);

// notes saved by older versions of the site may have spaces around them
const sameNote = (a: GivenAsk, b: GivenAsk) => notePart(a)?.note === notePart(b)?.note;

/** What `given` says by itself, a blank part being empty. */
export const statedAsk = (given: GivenAsk): Ask => ({
  ...BLANK,
  ...pricePart(given),
  ...notePart(given),
});

export const sameAsk = (a: Ask, b: Ask) => samePrice(a, b) && sameNote(a, b);

export function hasGiven(ask: Ask, given: GivenAsk) {
  const price = pricePart(given);
  const note = notePart(given);
  return (!price || samePrice(ask, price)) && (!note || sameNote(ask, note));
}

/** `given` is in the order said, so the last of each part wins. Null means no row is to change. */
export function sideAsk(held: readonly VersionRow[], given: readonly GivenAsk[]): Ask | null {
  const price = given.map(pricePart).findLast((part) => part !== null);
  const note = given.map(notePart).findLast((part) => part !== null);
  if (!price && !note) return null;
  return { ...newestAsk(held), ...price, ...note };
}

export const sideKey = (row: { slug: string; version: ObjektVersion | null }) =>
  JSON.stringify([row.slug, isReprintRow(row)]);

/** `held` is every hand-added row of the collections added to. */
export function planVersionAdds(
  held: readonly VersionRow[],
  adds: readonly VersionAdd[],
  { skipDups }: { skipDups: boolean },
) {
  const heldSides = Map.groupBy(held, sideKey);
  const heldSlugs = new Set(held.map((row) => row.slug));
  const taken = new Set<string>();
  const kept = adds.filter((add) => {
    if (!skipDups) return true;
    const key = sideKey(add);
    // no version says nothing about which side it is, so any copy of the collection is it
    const there = add.version === null ? heldSlugs.has(add.slug) : heldSides.has(key);
    if (there || taken.has(key)) return false;
    taken.add(key);
    return true;
  });

  const asks: SideAsk[] = [];
  const planned = new Map<string, { ask: Ask; original: boolean }>();
  for (const [key, side] of Map.groupBy(kept, sideKey)) {
    const rows = heldSides.get(key) ?? [];
    const { slug } = side[0]!;
    const reprint = isReprintRow(side[0]!);
    const original = [...rows, ...side].some((row) => row.version === "original");
    const ask = sideAsk(rows, side);
    if (ask) asks.push({ slug, reprint, original, ...ask });
    planned.set(key, { ask: ask ?? newestAsk(rows), original });
  }

  const add = kept.map((entry): NewVersionRow => {
    const { ask, original } = planned.get(sideKey(entry))!;
    return { slug: entry.slug, version: original ? "original" : entry.version, ...ask };
  });
  return { add, asks, skipped: adds.length - kept.length };
}

/**
 * `held` is every hand-added row of one collection. `label` goes to the rows with no version and is
 * written before `asks`, which find their rows by version.
 */
export function planVersionPrices(held: readonly VersionRow[], boxes: VersionBoxes) {
  const asks: SideAsk[] = [];
  const add: ObjektVersion[] = [];
  const slug = held[0]?.slug;
  if (slug === undefined) return { label: null, add, asks };

  const filled = {
    original: boxes.original !== null && isFilled(boxes.original),
    reprint: boxes.reprint !== null && isFilled(boxes.reprint),
  };
  const unlabelled = held.some((row) => row.version === null);
  let label: ObjektVersion | null = null;
  if (unlabelled && filled.original) label = "original";
  // with RS copies there, an emptied Original box means clearing its price, not selling them as RS
  else if (unlabelled && filled.reprint && !held.some(isReprintRow)) label = "reprint";

  const after = held.map((row) => row.version ?? label);
  for (const version of ["original", "reprint"] as const) {
    const reprint = version === "reprint";
    const hasRows = after.some((other) => (other === "reprint") === reprint);
    const lacking = filled[version] && !after.includes(version);
    if (lacking) add.push(version);
    if (!hasRows && !lacking) continue;
    const box = boxes[version] ?? {};
    asks.push({
      slug,
      reprint,
      original: !reprint && filled.original,
      ...BLANK,
      ...pricePart(box),
      ...notePart(box),
    });
  }
  return { label, add, asks };
}

export type CardAsk = { version: ObjektVersion | null; price: number | null; isQyop: boolean };

/** `fits` is newest first. An entry in a set has no price of its own to show. */
export function cardTerms<
  E extends Omit<Ask, "note"> & { version: ObjektVersion | null; setId: number | null },
>(fits: readonly E[]) {
  const loose = fits.filter((entry) => entry.setId === null);
  const newest = loose[0];
  if (!loose.some((entry) => entry.version !== null)) return { newest };
  const asks = [false, true].flatMap((reprint): CardAsk[] => {
    const side = loose.filter((entry) => isReprintRow(entry) === reprint);
    const latest = side[0];
    if (!latest) return [];
    const version = side.find((entry) => entry.version !== null)?.version ?? null;
    return [{ version, price: latest.isQyop ? null : latest.price, isQyop: latest.isQyop }];
  });
  return { newest, asks };
}
