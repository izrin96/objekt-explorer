import {
  type Ask,
  hasGiven,
  sameAsk,
  statedAsk,
  type SideAsk,
  sideAsk,
  sideKey,
  type VersionRow,
} from "@repo/lib/list-version";
import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { type ListType, takesVersion, WANT_COUNT_MAX } from "../schemas/list";
import type { ImportProblem, ImportRow } from "../schemas/list-import";
import { followedRatio, type ListPost, ownRatioOf, takesRatio } from "../schemas/trade-ratio";
import type { CopyRow } from "./list-copy";
import { hasExact, isWanted } from "./want-count";

export type ImportCopy = { id: string; slug: string; serial: number; transferable: boolean };

type HandAddedEntry = { collectionSlug: string | null; objektId: string | null } & Partial<
  Pick<VersionRow, "id" | "price" | "isQyop" | "note" | "version">
>;

export type ImportFound<Copy extends ImportCopy> =
  | { bound: true; slugs: ReadonlySet<string>; copies: readonly Copy[] }
  | {
      bound: false;
      slugs: ReadonlySet<string>;
      slugByToken: ReadonlyMap<string, string>;
      versioned?: ReadonlySet<string>;
    };

type Outcome<Copy> =
  | { slug: string; copy: Copy | null; version?: ObjektVersion }
  | "on_list"
  | ImportProblem;

type ImportPlan<Copy> = {
  entries: CopyRow[];
  onListRows: number[];
  problems: { row: number; reason: ImportProblem }[];
  pins: { row: number; copy: Copy }[];
  asks: SideAsk[];
  repriced: Repriced[];
  overruled: number[];
};

type ImportTarget = { listType: ListType; ratio: number | null; post: ListPost };

export function planImport<Copy extends ImportCopy>(
  list: ImportTarget,
  rows: readonly ImportRow[],
  found: ImportFound<Copy>,
  handAdded: readonly HandAddedEntry[],
  reprices = true,
): ImportPlan<Copy> {
  if (!found.bound && takesVersion(list.listType, found.bound)) {
    return versionPlan<Copy>(rows, found, handAdded, reprices);
  }

  const outcomes = found.bound
    ? boundOutcomes(rows, found, handAdded)
    : list.listType === "want"
      ? wantOutcomes(rows, found, handAdded)
      : unboundOutcomes(rows, found, handAdded);

  const entries: CopyRow[] = [];
  const entryRows: number[] = [];
  const onListRows: number[] = [];
  const problems: { row: number; reason: ImportProblem }[] = [];
  const pins: { row: number; copy: Copy }[] = [];
  for (const [i, row] of rows.entries()) {
    const outcome = outcomes[i]!;
    if (outcome === "on_list") onListRows.push(row.row);
    else if (typeof outcome === "string") problems.push({ row: row.row, reason: outcome });
    else {
      const { slug, copy, version } = outcome;
      entryRows.push(row.row);
      entries.push({
        collectionSlug: slug,
        objektId: copy?.id ?? null,
        ...valuesOf(list, row),
        ...(version && { version }),
      });
      if (copy && row.tokenId === undefined) pins.push({ row: row.row, copy });
    }
  }
  const overruled = list.listType === "want" ? shareWantNotes(entries, entryRows) : [];
  return { entries, onListRows, problems, pins, asks: [], repriced: [], overruled };
}

/** Gives each new want tile the last note its rows have; returns the rows whose own is not it. */
function shareWantNotes(entries: CopyRow[], rows: readonly number[]) {
  const tiles = Map.groupBy(entries.entries(), ([, entry]) =>
    wantKey(entry.collectionSlug, entry.version),
  );
  const lost: number[] = [];
  for (const tile of tiles.values()) {
    const note = tile.map(([, entry]) => entry.note).findLast((own) => own !== null) ?? null;
    for (const [i, entry] of tile) {
      if (entry.note !== null && entry.note !== note) lost.push(rows[i]!);
      entry.note = note;
    }
  }
  return lost.toSorted((a, b) => a - b);
}

type Repriced = Ask & { row: number; rows: number[] };

type UnboundFound = Extract<ImportFound<ImportCopy>, { bound: false }>;

const NO_ASK: Ask = { price: null, isQyop: false, note: null };

function namedSlug(
  { tokenId, slug = "" }: ImportRow,
  slugs: ReadonlySet<string>,
  slugByToken: ReadonlyMap<string, string>,
) {
  if (tokenId !== undefined) return slugByToken.get(tokenId);
  return slugs.has(slug) ? slug : undefined;
}

function versionPlan<Copy extends ImportCopy>(
  rows: readonly ImportRow[],
  { slugs, slugByToken, versioned }: UnboundFound,
  handAdded: readonly HandAddedEntry[],
  reprices: boolean,
) {
  const problems: { row: number; reason: ImportProblem }[] = [];
  const read = rows.flatMap((row) => {
    const slug = namedSlug(row, slugs, slugByToken);
    if (slug === undefined) problems.push({ row: row.row, reason: "unknown" });
    else if (row.version && !versioned?.has(slug)) {
      problems.push({ row: row.row, reason: "one_version" });
    } else return [{ ...row, slug, version: row.version ?? null }];
    return [];
  });

  const held = Map.groupBy(
    handAdded.map((entry): VersionRow => ({
      id: entry.id ?? 0,
      slug: entry.collectionSlug ?? "",
      version: entry.version ?? null,
      price: entry.price ?? null,
      isQyop: entry.isQyop ?? false,
      note: entry.note ?? null,
    })),
    sideKey,
  );

  const entries: CopyRow[] = [];
  const onListRows: number[] = [];
  const pins: { row: number; copy: Copy }[] = [];
  const asks: SideAsk[] = [];
  const repriced: Repriced[] = [];
  const overruled: number[] = [];
  for (const [key, side] of Map.groupBy(read, sideKey)) {
    const listed = held.get(key) ?? [];
    const { slug, version } = side[0]!;
    const reprint = version === "reprint";
    const ask = sideAsk(listed, side);
    const asListed = side.every((row) => listed.some((entry) => sameAsk(entry, statedAsk(row))));
    const kept =
      listed.length > 0 &&
      (!reprices || !ask || asListed || listed.some((entry) => sameAsk(entry, ask)));
    if (ask) {
      // on a list left as it was, a row saying what one of its entries says has lost nothing
      const lost = side.filter(
        (row) => !hasGiven(ask, row) && !(kept && listed.some((entry) => hasGiven(entry, row))),
      );
      overruled.push(...lost.map((row) => row.row));
    }

    if (listed.length === 0) {
      const original = side.some((row) => row.version === "original");
      const label: ObjektVersion | null = reprint ? "reprint" : original ? "original" : null;
      entries.push(
        ...side.map(() => ({
          collectionSlug: slug,
          objektId: null,
          ...(ask ?? NO_ASK),
          ratio: null,
          ...(label && { version: label }),
        })),
      );
    } else if (kept) {
      onListRows.push(...side.map((row) => row.row));
    } else {
      const numbers = side.map((row) => row.row);
      const original = listed.some((row) => row.version === "original");
      asks.push({ slug, reprint, original, ...ask! });
      repriced.push({ row: numbers.at(-1)!, rows: numbers, ...ask! });
    }
  }
  const byRow = (a: number, b: number) => a - b;
  return {
    entries,
    onListRows: onListRows.toSorted(byRow),
    problems: problems.toSorted((a, b) => a.row - b.row),
    pins,
    asks,
    repriced: repriced.toSorted((a, b) => a.row - b.row),
    overruled: overruled.toSorted(byRow),
  };
}

function valuesOf(list: ImportTarget, row: ImportRow) {
  const priced = list.listType === "sale";
  const isQyop = priced && row.isQyop === true;
  const follows = followedRatio(list.ratio, list.post);
  const ratio = takesRatio(list.listType) ? ownRatioOf(row.ratio ?? null, follows) : null;
  return {
    price: priced && !isQyop && row.price ? row.price : null,
    isQyop,
    note: row.note?.trim() || null,
    ratio: ratio === follows ? null : ratio,
  };
}

type Pool<Copy> = { listed: Copy[]; free: Copy[]; untransferable: boolean };

function boundOutcomes<Copy extends ImportCopy>(
  rows: readonly ImportRow[],
  { slugs, copies }: { slugs: ReadonlySet<string>; copies: readonly Copy[] },
  handAdded: readonly HandAddedEntry[],
): Outcome<Copy>[] {
  const held = new Map(copies.map((copy) => [copy.id, copy]));
  const listed = new Set(handAdded.flatMap((entry) => entry.objektId ?? []));
  const used = new Set<string>();

  const bestLast = [...held.values()].toSorted(
    (a, b) => a.serial - b.serial || Number(b.id) - Number(a.id),
  );
  const poolsBy = (keyOf: (copy: Copy) => string) => {
    const pools = new Map<string, Pool<Copy>>();
    for (const copy of bestLast) {
      const key = keyOf(copy);
      const pool = pools.get(key) ?? { listed: [], free: [], untransferable: false };
      pools.set(key, pool);
      if (listed.has(copy.id)) pool.listed.push(copy);
      else if (copy.transferable) pool.free.push(copy);
      else pool.untransferable = true;
    }
    return pools;
  };
  const serialKey = (slug: string, serial: number) => `${slug} ${serial}`;
  const bySerial = poolsBy((copy) => serialKey(copy.slug, copy.serial));
  const bySlug = poolsBy((copy) => copy.slug);

  const popUnused = (from: Copy[]) => {
    for (let copy = from.pop(); copy; copy = from.pop()) {
      if (used.has(copy.id)) continue;
      used.add(copy.id);
      return copy;
    }
    return null;
  };

  const takeNamed = (tokenId: string): Outcome<Copy> => {
    if (listed.has(tokenId)) {
      used.add(tokenId);
      return "on_list";
    }
    if (used.has(tokenId)) return "same_copy";
    const copy = held.get(tokenId);
    if (!copy) return "not_held";
    if (!copy.transferable) return "not_transferable";
    used.add(tokenId);
    return { slug: copy.slug, copy };
  };

  const takeListedThenFree = (
    pool: Pool<Copy> | undefined,
    slug: string,
    whenUsedUp: ImportProblem,
  ): Outcome<Copy> => {
    if (!pool) return slugs.has(slug) ? "not_held" : "unknown";
    if (popUnused(pool.listed)) return "on_list";
    const copy = popUnused(pool.free);
    if (copy) return { slug, copy };
    return pool.untransferable ? "not_transferable" : whenUsedUp;
  };

  const afterTokens = rows.map(({ tokenId }) =>
    tokenId === undefined ? null : takeNamed(tokenId),
  );
  const afterSerials = rows.map(({ slug = "", serial }, i) => {
    const done = afterTokens[i] ?? null;
    if (done !== null || serial === undefined) return done;
    return takeListedThenFree(bySerial.get(serialKey(slug, serial)), slug, "same_copy");
  });
  return rows.map(
    ({ slug = "" }, i) => afterSerials[i] ?? takeListedThenFree(bySlug.get(slug), slug, "not_held"),
  );
}

function unboundOutcomes(
  rows: readonly ImportRow[],
  { slugs, slugByToken }: UnboundFound,
  handAdded: readonly HandAddedEntry[],
): Outcome<never>[] {
  const listed = new Set(handAdded.map((entry) => entry.collectionSlug));
  return rows.map((row) => {
    const slug = namedSlug(row, slugs, slugByToken);
    if (slug === undefined) return "unknown";
    return listed.has(slug) ? "on_list" : { slug, copy: null };
  });
}

function wantOutcomes(
  rows: readonly ImportRow[],
  { slugs, slugByToken, versioned }: UnboundFound,
  handAdded: readonly HandAddedEntry[],
): Outcome<never>[] {
  const listed = Map.groupBy(handAdded, (entry) => entry.collectionSlug);
  const read = rows.map((row) => {
    const slug = namedSlug(row, slugs, slugByToken);
    if (slug === undefined) return "unknown";
    if (row.version && !versioned?.has(slug)) return "one_version";
    return { slug, version: row.version ?? null };
  });
  const named = Map.groupBy(
    read.filter((row) => typeof row !== "string"),
    (row) => row.slug,
  );
  const counts = new Map<string, number>();
  return read.map((row) => {
    if (typeof row === "string") return row;
    const { slug, version } = row;
    const held = listed.get(slug) ?? [];
    if (isWanted(held, version) || (version === null && hasExact(named.get(slug)!))) {
      return "on_list";
    }
    const count = counts.get(slug) ?? held.length;
    if (count >= WANT_COUNT_MAX) return "over_limit";
    counts.set(slug, count + 1);
    return { slug, copy: null, version: version ?? undefined };
  });
}
