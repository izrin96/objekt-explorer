import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { transfers } from "@repo/db/indexer/schema";
import { and, eq, gte, inArray, lte, or } from "drizzle-orm";

import {
  anyCopyShortfall,
  firstItemRefusal,
  inAnyCopyScope,
  itemVerdict,
  overPromisedCopies,
  reachedReceiver,
} from "../../lib/offer-rules";
import { shareOnList } from "../../lib/offer-sets";
import { transferKey } from "../../lib/trade-match";
import { copyKey } from "../../lib/trade-rank";
import { unique } from "../../lib/unique";
import { fetchCopies, fetchObjekts, openAnyCopyLegs, refuseOffer, reservedIds } from "./core";
import type { SetsAtSend } from "./set-asks";
import { usedTransfers } from "./verify";

export type Side = "give" | "get";
export type ItemRow = { side: Side; collectionSlug: string; objektId: string | null };

type ItemParties = {
  giverId: (side: Side) => string;
  holders: (side: Side) => ReadonlySet<string>;
  copyHolders: (side: Side) => ReadonlySet<string>;
  sent?: {
    windowStarts: ReadonlyMap<string, string>;
    until?: string;
    receivers: (side: Side) => ReadonlySet<string>;
  };
  getScope?: ReadonlyMap<string, ReadonlySet<string> | null>;
  getSets?: SetsAtSend;
};

type SentCandidate = { side: Side; objektId: string; windowStart: string };

type SendParties = Pick<ItemParties, "holders" | "sent">;

async function sentEarly(items: SentCandidate[], parties: SendParties, tx: Tx | typeof db) {
  const sent = new Map<string, string>();
  if (!parties.sent || items.length === 0) return sent;
  const { receivers, until } = parties.sent;
  const rows = await Promise.all(
    (["give", "get"] as const).map((side) => {
      const given = items.filter((item) => item.side === side);
      const from = [...parties.holders(side)];
      const to = [...receivers(side)];
      if (given.length === 0 || from.length === 0 || to.length === 0) return Promise.resolve([]);
      return indexer
        .select({
          objektId: transfers.objektId,
          hash: transfers.hash,
          tokenId: transfers.tokenId,
          timestamp: transfers.timestamp,
        })
        .from(transfers)
        .where(
          and(
            or(
              ...given.map((item) =>
                and(
                  eq(transfers.objektId, item.objektId),
                  gte(transfers.timestamp, item.windowStart),
                ),
              ),
            ),
            inArray(transfers.from, from),
            inArray(transfers.to, to),
            until === undefined ? undefined : lte(transfers.timestamp, until),
          ),
        )
        .orderBy(transfers.timestamp);
    }),
  );
  const found = rows.flat();
  const used = await usedTransfers(
    tx,
    found.map((row) => row.hash),
  );
  for (const row of found) {
    if (row.objektId && !used.has(transferKey(row))) sent.set(row.objektId, row.timestamp);
  }
  return sent;
}

/** Of `items`, the objekts a transfer in their window took to the other party, with its time. */
export function sentWhileOpen(
  items: readonly ItemRow[],
  found: ReadonlyMap<string, { owner: string; slug: string }>,
  parties: SendParties,
  tx: Tx | typeof db = db,
) {
  const elsewhere = items.flatMap(({ side, collectionSlug, objektId }): SentCandidate[] => {
    const windowStart = objektId === null ? undefined : parties.sent?.windowStarts.get(objektId);
    if (objektId === null || !parties.sent || windowStart === undefined) return [];
    const reached = reachedReceiver(
      { collectionSlug },
      found.get(objektId),
      parties.sent.receivers(side),
    );
    return reached ? [{ side, objektId, windowStart }] : [];
  });
  return sentEarly(elsewhere, parties, tx);
}

type CopyNeed = {
  side: Side;
  giverId: string;
  held: Map<string, number>;
  specificSlugs: string[];
  named: { id: string; slug: string }[];
  counted: { id: string; slug: string }[];
  sets?: {
    slugs: string[];
    askedByName: ReadonlyMap<number, string[]>;
    share: (promised: (slug: string) => number) => ReturnType<typeof shareOnList>;
  };
};

export async function checkItems(
  items: ItemRow[],
  parties: ItemParties,
  tx: Tx | typeof db = db,
): Promise<{ needs: CopyNeed[]; sent: ReadonlyMap<string, string> }> {
  const specific = items.filter((item) => item.objektId !== null);
  const anyCopy = items.filter((item) => item.objektId === null);
  const slugsOf = (side: Side) =>
    unique(anyCopy.filter((item) => item.side === side).map((item) => item.collectionSlug));
  const found = await fetchObjekts(specific.map((item) => item.objektId!));
  const early = await sentWhileOpen(specific, found, parties, tx);
  const specificSlugsOf = (side: Side) =>
    unique(
      specific
        .filter((item) => item.side === side && !early.has(item.objektId!))
        .map((item) => item.collectionSlug),
    );
  const setSlugs = unique(
    (parties.getSets?.entries ?? []).flatMap((entry) =>
      entry.setId === null ? [] : [entry.collectionSlug],
    ),
  );
  const copies = await Promise.all(
    (["give", "get"] as const).map((side) =>
      fetchCopies(
        unique([...slugsOf(side), ...specificSlugsOf(side), ...(side === "get" ? setSlugs : [])]),
        [...parties.copyHolders(side)],
      ),
    ),
  );
  const reserved = await reservedIds(
    [...specific.map((item) => item.objektId!), ...copies.flat().map((o) => o.id)],
    tx,
  );

  const refusal = firstItemRefusal(
    specific.map((item) => {
      const objekt = found.get(item.objektId!);
      const valid = objekt && objekt.slug === item.collectionSlug ? objekt : undefined;
      return {
        objektId: item.objektId!,
        verdict: early.has(item.objektId!)
          ? "ok"
          : itemVerdict(valid, parties.holders(item.side), reserved.has(item.objektId!)),
      };
    }),
  );
  if (refusal) refuseOffer(refusal.reason, { objektIds: refusal.objektIds });

  const named = new Set(specific.map((item) => item.objektId!));
  const needs = (["give", "get"] as const).map((side, i): CopyNeed => {
    const counted: CopyNeed["counted"] = [];
    const asked = new Set([...slugsOf(side), ...specificSlugsOf(side)]);
    for (const copy of copies[i]!) {
      if (!asked.has(copy.slug)) continue;
      if (!copy.transferable || reserved.has(copy.id) || named.has(copy.id)) continue;
      const anyAsked = side === "get" && slugsOf(side).includes(copy.slug);
      if (anyAsked && parties.getScope && !inAnyCopyScope(parties.getScope, copy)) continue;
      counted.push({ id: copy.id, slug: copy.slug });
    }
    return {
      side,
      giverId: parties.giverId(side),
      held: countCopies(counted).held,
      specificSlugs: specificSlugsOf(side),
      named: specific.flatMap((item) =>
        item.side === side && !early.has(item.objektId!)
          ? [{ id: item.objektId!, slug: item.collectionSlug }]
          : [],
      ),
      counted,
      ...(side === "get" &&
        parties.getSets && {
          sets: {
            slugs: setSlugs,
            askedByName: parties.getSets.askedByName,
            share: shareOfSets(parties.getSets, copies[i]!, { reserved, named }),
          },
        }),
    };
  });
  await refuseCopyShortfall(anyCopy, needs, tx);
  return { needs, sent: early };
}

function shareOfSets(
  { entries, sets, askedByName }: SetsAtSend,
  copies: readonly { id: string; slug: string; transferable: boolean }[],
  taken: { reserved: ReadonlySet<string>; named: ReadonlySet<string> },
) {
  const held = new Map(copies.map((copy) => [copy.id, copy]));
  const asked = new Set(askedByName.keys());
  return (promised: (slug: string) => number) =>
    shareOnList({ entries, sets, held, ...taken, asked, promised });
}

function countCopies(counted: CopyNeed["counted"]) {
  const held = new Map<string, number>();
  for (const copy of counted) held.set(copy.slug, (held.get(copy.slug) ?? 0) + 1);
  return { held };
}

function refuseBrokenSets(
  askedByName: ReadonlyMap<number, readonly string[]>,
  whole: readonly { id: number }[],
) {
  const ids = new Set(whole.map((set) => set.id));
  const broken = [...askedByName].flatMap(([id, slugs]) => (ids.has(id) ? [] : slugs));
  if (broken.length > 0) refuseOffer("set_partial", { collectionSlugs: unique(broken) });
}

/**
 * Under the givers' any-copy locks, `recheck` first drops the counted copies that an accept
 * committed since reserved by name, which the open any-copy legs alone would miss.
 */
export async function refuseCopyShortfall(
  anyCopy: ItemRow[],
  counted: CopyNeed[],
  tx: Tx | typeof db,
  recheck = false,
) {
  const reservedSince = recheck
    ? await reservedIds(
        counted.flatMap((need) => need.counted.map((copy) => copy.id)),
        tx,
      )
    : new Set<string>();
  const needs =
    reservedSince.size === 0
      ? counted
      : counted.map((need) =>
          Object.assign(
            {},
            need,
            countCopies(need.counted.filter((copy) => !reservedSince.has(copy.id))),
          ),
        );
  const slugsOf = (need: CopyNeed) =>
    unique(
      anyCopy
        .filter((i) => i.side === need.side)
        .map((i) => i.collectionSlug)
        .concat(need.specificSlugs),
    );
  if (needs.every((need) => slugsOf(need).length === 0)) return;
  const promised = await openAnyCopyLegs(
    needs.map((need) => ({
      userId: need.giverId,
      slugs: unique([...slugsOf(need), ...(need.sets?.slugs ?? [])]),
    })),
    tx,
  );
  const collectionSlugs: string[] = [];
  const objektIds: string[] = [];
  for (const need of needs) {
    const promisedOf = (slug: string) => promised.get(copyKey(need.giverId, slug)) ?? 0;
    const left = new Map(
      slugsOf(need).map((slug) => [slug, (need.held.get(slug) ?? 0) - promisedOf(slug)]),
    );
    const share = need.sets?.share(promisedOf);
    if (need.sets && share) refuseBrokenSets(need.sets.askedByName, share.whole);
    const forAny = new Map(
      [...left].map(([slug, copies]) => [slug, copies - (share?.keptBack.get(slug) ?? 0)]),
    );
    collectionSlugs.push(
      ...anyCopyShortfall(
        anyCopy.filter((item) => item.side === need.side),
        forAny,
      ),
    );
    objektIds.push(...overPromisedCopies(need.named, left));
  }
  if (collectionSlugs.length + objektIds.length > 0) {
    refuseOffer("not_owned", {
      collectionSlugs: unique(collectionSlugs),
      objektIds,
      promised: collectionSlugs.length === 0,
    });
  }
}
