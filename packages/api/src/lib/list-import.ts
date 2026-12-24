import { type ListType, WANT_COUNT_MAX } from "../schemas/list";
import type { ImportProblem, ImportRow } from "../schemas/list-import";
import { takesRatio } from "../schemas/trade-ratio";
import type { CopyRow } from "./list-copy";

export type ImportCopy = { id: string; slug: string; serial: number; transferable: boolean };

type HandAddedEntry = { collectionSlug: string | null; objektId: string | null };

export type ImportFound<Copy extends ImportCopy> =
  | { bound: true; slugs: ReadonlySet<string>; copies: readonly Copy[] }
  | { bound: false; slugs: ReadonlySet<string>; slugByToken: ReadonlyMap<string, string> };

type Outcome<Copy> = { slug: string; copy: Copy | null } | "on_list" | ImportProblem;

export function planImport<Copy extends ImportCopy>(
  list: { listType: ListType; ratio: number | null },
  rows: readonly ImportRow[],
  found: ImportFound<Copy>,
  handAdded: readonly HandAddedEntry[],
) {
  const outcomes = found.bound
    ? boundOutcomes(rows, found, handAdded)
    : unboundOutcomes(rows, found, handAdded, list.listType === "want" ? WANT_COUNT_MAX : Infinity);

  const entries: CopyRow[] = [];
  const onListRows: number[] = [];
  const problems: { row: number; reason: ImportProblem }[] = [];
  const pins: { row: number; copy: Copy }[] = [];
  for (const [i, row] of rows.entries()) {
    const outcome = outcomes[i]!;
    if (outcome === "on_list") onListRows.push(row.row);
    else if (typeof outcome === "string") problems.push({ row: row.row, reason: outcome });
    else {
      const { slug, copy } = outcome;
      entries.push({ collectionSlug: slug, objektId: copy?.id ?? null, ...valuesOf(list, row) });
      if (copy && row.tokenId === undefined) pins.push({ row: row.row, copy });
    }
  }
  return { entries, onListRows, problems, pins };
}

function valuesOf(list: { listType: ListType; ratio: number | null }, row: ImportRow) {
  const priced = list.listType === "sale";
  const isQyop = priced && row.isQyop === true;
  const ratio = takesRatio(list.listType) ? (row.ratio ?? null) : null;
  return {
    price: priced && !isQyop && row.price ? row.price : null,
    isQyop,
    note: (priced && row.note?.trim()) || null,
    ratio: ratio === list.ratio ? null : ratio,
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
  { slugs, slugByToken }: { slugs: ReadonlySet<string>; slugByToken: ReadonlyMap<string, string> },
  handAdded: readonly HandAddedEntry[],
  max: number,
): Outcome<never>[] {
  const listed = new Set(handAdded.map((entry) => entry.collectionSlug));
  const counts = new Map<string, number>();
  return rows.map(({ tokenId, slug: named = "" }) => {
    const slug =
      tokenId === undefined ? (slugs.has(named) ? named : undefined) : slugByToken.get(tokenId);
    if (slug === undefined) return "unknown";
    if (listed.has(slug)) return "on_list";
    const count = counts.get(slug) ?? 0;
    if (count >= max) return "over_limit";
    counts.set(slug, count + 1);
    return { slug, copy: null };
  });
}
