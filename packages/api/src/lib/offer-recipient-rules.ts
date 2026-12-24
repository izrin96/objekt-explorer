import type { GetItemInput } from "../schemas/offer";
import { entriesFitting, type ListEntryRef, matchEntry } from "./offer-rules";
import { unique } from "./unique";

type Item = { collectionSlug: string; objektId?: string | null };

export type AskedBefore = { objektIds: ReadonlySet<string>; anyCopySlugs: ReadonlySet<string> };

export const NOTHING_ASKED: AskedBefore = { objektIds: new Set(), anyCopySlugs: new Set() };

export function askedBefore(item: Item, asked: AskedBefore) {
  return (
    (item.objektId != null && asked.objektIds.has(item.objektId)) ||
    asked.anyCopySlugs.has(item.collectionSlug)
  );
}

/** `wanted` is which gives' collections the want lists `wantRuleOf` named hold, or null when no closed post holds the offer. */
export function unwantedGives<T extends Item>(
  gives: readonly T[],
  wanted: ReadonlySet<string> | null,
  asked: AskedBefore,
): T[] {
  if (wanted === null) return [];
  return gives.filter((item) => !wanted.has(item.collectionSlug) && !askedBefore(item, asked));
}

export type OnePostAsk<T> = {
  item: T;
  kept: boolean;
  candidates: readonly number[];
  preferred?: number;
};

export function askCandidates(
  item: { objektId?: string },
  fitting: readonly number[],
  preferred: number | undefined,
): readonly number[] {
  const picked = item.objektId === undefined && preferred !== undefined;
  return picked && fitting.includes(preferred) ? [preferred] : fitting;
}

export type OnePostVerdict<T> =
  | { ok: true; listId: number | null }
  | { ok: false; listId: number | null; refused: T[] };

export function onePostVerdict<T>(
  asks: readonly OnePostAsk<T>[],
  post: number | null,
): OnePostVerdict<T> {
  const open = asks.filter((ask) => !ask.kept);
  if (open.length === 0) return { ok: true, listId: null };
  const first = open[0]!;
  const fitsAll = (id: number) => open.every((ask) => ask.candidates.includes(id));
  const listId =
    post ??
    (first.preferred !== undefined && first.candidates.includes(first.preferred)
      ? first.preferred
      : undefined) ??
    first.candidates.find(fitsAll) ??
    first.candidates[0];
  if (listId === undefined)
    return { ok: false, listId: null, refused: open.map((ask) => ask.item) };
  const refused = open.filter((ask) => !ask.candidates.includes(listId)).map((ask) => ask.item);
  return refused.length === 0 ? { ok: true, listId } : { ok: false, listId, refused };
}

type PlacedEntry = ListEntryRef & { listId: number };

export type PlacedAsk = {
  item: GetItemInput;
  listId: number | null;
  kept: boolean;
  /** the partner put the objekt up in the countered offer, whether or not a list still fits it */
  keptFromOffer: boolean;
  byCollection: boolean;
};

export type PlacedAsks =
  | { ok: true; rows: PlacedAsk[]; chosen: number | null; onPost: number | null; newAsk: boolean }
  | {
      ok: false;
      reason: "not_listed" | "other_post";
      detail: { objektIds?: string[]; collectionSlugs?: string[] };
    };

export function placeAsks(i: {
  asks: readonly GetItemInput[];
  entries: PlacedEntry[];
  kept: { objekts: ReadonlyMap<string, string> } | null;
  hasLists: boolean;
  post: number | null;
}): PlacedAsks {
  const { entries, kept, hasLists } = i;
  const keptObjekt = (item: { objektId?: string; collectionSlug: string }) =>
    item.objektId !== undefined && kept?.objekts.get(item.objektId) === item.collectionSlug;
  const getRows: PlacedAsk[] = [];
  for (const item of i.asks) {
    const entry = matchEntry(item, entries);
    const keptFromOffer = keptObjekt(item);
    if (entry) {
      const byCollection = item.objektId !== undefined && entry.objektId === null;
      getRows.push({ item, listId: entry.listId, kept: false, keptFromOffer, byCollection });
      continue;
    }
    if (!keptFromOffer) {
      return {
        ok: false,
        reason: "not_listed",
        detail: item.objektId
          ? { objektIds: [item.objektId] }
          : { collectionSlugs: [item.collectionSlug] },
      };
    }
    getRows.push({ item, listId: null, kept: true, keptFromOffer, byCollection: false });
  }
  let onPost = i.post;
  let chosen: number | null = null;
  if (hasLists) {
    const listIdOf = new Map(entries.map((entry) => [entry.listSlug, entry.listId]));
    const asks = getRows.map((row) => {
      const preferred =
        row.item.listSlug === undefined ? undefined : listIdOf.get(row.item.listSlug);
      const fitting = unique(entriesFitting(row.item, entries).map((entry) => entry.listId));
      return {
        item: row,
        kept: row.keptFromOffer,
        candidates: askCandidates(row.item, fitting, preferred),
        preferred,
      };
    });
    const verdict = onePostVerdict(asks, i.post);
    if (!verdict.ok) {
      return {
        ok: false,
        reason: "other_post",
        detail: {
          objektIds: verdict.refused.flatMap((row) =>
            row.item.objektId ? [row.item.objektId] : [],
          ),
          collectionSlugs: verdict.refused.flatMap((row) =>
            row.item.objektId === undefined ? [row.item.collectionSlug] : [],
          ),
        },
      };
    }
    chosen = verdict.listId;
    const onChosen = entries.filter((entry) => entry.listId === chosen);
    for (const row of getRows) {
      if (chosen !== null && row.listId !== null && !row.keptFromOffer) {
        row.listId = chosen;
        row.byCollection =
          row.item.objektId !== undefined && matchEntry(row.item, onChosen)?.objektId === null;
      }
    }
    onPost ??= chosen;
  }
  const newAsk = getRows.some((row) => !row.keptFromOffer);
  return { ok: true, rows: getRows, chosen, onPost, newAsk };
}

export function notWanted(i: {
  side: "give" | "get";
  viewerIsRecipient: boolean;
  wanted: boolean;
  asked: boolean;
}) {
  return i.viewerIsRecipient && i.side === "give" && !i.wanted && !i.asked;
}

export type GivesCheck = { post: number; row?: number } | { want: number } | "every";

export type NamedPost = { row: number; lead: number };

export function namedRowOf(named: NamedPost | null, stored: number | null): number | null {
  return named !== null && stored !== null && named.lead === stored ? named.row : null;
}

export function givesRuleOf(i: {
  newAsk: boolean;
  counter: boolean;
  onPost: number | null;
  wantList: number | null;
  named?: NamedPost | null;
}): { check: GivesCheck; stored: number | null } {
  const onPost = (post: number): GivesCheck => {
    const row = namedRowOf(i.named ?? null, post);
    return row === null ? { post } : { post, row };
  };
  if (i.newAsk) return { check: i.onPost === null ? "every" : onPost(i.onPost), stored: i.onPost };
  if (i.counter) return { check: "every", stored: null };
  if (i.wantList !== null) return { check: { want: i.wantList }, stored: i.onPost ?? i.wantList };
  if (i.onPost !== null) return { check: onPost(i.onPost), stored: i.onPost };
  return { check: "every", stored: null };
}

export type PartnerRow = {
  id: number;
  leadListId: number;
  wantListId: number | null;
  leadIsWant: boolean;
  leadOnTrade: boolean;
  wantOnTrade: boolean;
  openToOffers: boolean;
};

export function wantSideOnTrade(row: PartnerRow): number | null {
  if (row.wantListId !== null) return row.wantOnTrade ? row.wantListId : null;
  return row.leadIsWant && row.leadOnTrade ? row.leadListId : null;
}

export function closedWantLists(rows: readonly PartnerRow[]): number[] {
  return unique(
    rows.flatMap((row) => {
      const want = row.openToOffers ? null : wantSideOnTrade(row);
      return want === null ? [] : [want];
    }),
  );
}

export function anyClosedOnTrade(rows: readonly PartnerRow[]): boolean {
  return rows.some((row) => !row.openToOffers && (row.leadOnTrade || row.wantOnTrade));
}

export function wantRuleOf(
  check: GivesCheck,
  rows: readonly PartnerRow[],
): readonly number[] | "none" | null {
  if (check === "every") {
    const lists = closedWantLists(rows);
    return lists.length === 0 ? null : lists;
  }
  const list = "post" in check ? check.post : check.want;
  const row =
    "post" in check && check.row !== undefined
      ? rows.find((r) => r.id === check.row)
      : rows.find((r) => r.leadListId === list || r.wantListId === list);
  if (row === undefined || row.openToOffers) return null;
  const want =
    "want" in check ? check.want : (row.wantListId ?? (row.leadIsWant ? row.leadListId : null));
  return want === null ? "none" : [want];
}

export function rowPost(
  counts: ReadonlyMap<number, number>,
  order: readonly number[],
  lead: number | null,
): number | null {
  let best: number | null = null;
  let most = 0;
  for (const id of order) {
    const n = counts.get(id) ?? 0;
    if (n > most || (n === most && n > 0 && id === lead)) {
      best = id;
      most = n;
    }
  }
  return best;
}

export function oneListOf(
  matches: readonly { partnerListIds: readonly number[] }[],
  candidates: readonly { id: number; slug: string }[],
  lead: string | undefined,
): number | null {
  const counts = new Map<number, number>();
  for (const match of matches) {
    for (const id of new Set(match.partnerListIds)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const leadId = candidates.find((candidate) => candidate.slug === lead)?.id ?? null;
  return rowPost(
    counts,
    candidates.map((candidate) => candidate.id),
    leadId,
  );
}
