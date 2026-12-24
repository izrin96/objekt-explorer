import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { transfers } from "@repo/db/indexer/schema";
import { and, gte, inArray } from "drizzle-orm";

import {
  anyCopyShortfall,
  firstItemRefusal,
  inAnyCopyScope,
  itemVerdict,
  overPromisedCopies,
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
  sent?: { since: string; receivers: (side: Side) => ReadonlySet<string> };
  getScope?: ReadonlyMap<string, ReadonlySet<string> | null>;
  /** given only when an ask for any copy is for a collection one of the list's sets holds */
  getSets?: SetsAtSend;
};

async function sentEarly(items: ItemRow[], parties: ItemParties, tx: Tx | typeof db) {
  const sent = new Set<string>();
  if (!parties.sent || items.length === 0) return sent;
  const { since, receivers } = parties.sent;
  const rows = await Promise.all(
    (["give", "get"] as const).map((side) => {
      const ids = items.filter((i) => i.side === side).map((i) => i.objektId!);
      const from = [...parties.holders(side)];
      const to = [...receivers(side)];
      if (ids.length === 0 || from.length === 0 || to.length === 0) return Promise.resolve([]);
      return indexer
        .select({ objektId: transfers.objektId, hash: transfers.hash, tokenId: transfers.tokenId })
        .from(transfers)
        .where(
          and(
            inArray(transfers.objektId, ids),
            inArray(transfers.from, from),
            inArray(transfers.to, to),
            gte(transfers.timestamp, since),
          ),
        );
    }),
  );
  const found = rows.flat();
  const used = await usedTransfers(
    tx,
    found.map((row) => row.hash),
  );
  for (const row of found) {
    if (row.objektId && !used.has(transferKey(row))) sent.add(row.objektId);
  }
  return sent;
}

type CopyNeed = {
  side: Side;
  giverId: string;
  held: Map<string, number>;
  specificSlugs: string[];
  named: { id: string; slug: string }[];
  counted: { id: string; slug: string }[];
  sets?: {
    /** every collection the list's sets hold, whether or not it was asked for */
    slugs: string[];
    askedByName: ReadonlyMap<number, string[]>;
    share: (promised: (slug: string) => number) => ReturnType<typeof shareOnList>;
  };
};

/**
 * Specific objekts must sit with the side that gives them, transferable and unreserved;
 * any-copy items need as many such copies, beyond the ones named and the ones already
 * promised to open any-copy legs, as the offer asks for, and a named copy must not be one
 * those legs already count on. Copies the list's sets keep back are not free for any-copy items.
 * Returns the copies counted before the promised ones, so accept can recheck those under its lock.
 */
export async function checkItems(
  items: ItemRow[],
  parties: ItemParties,
  tx: Tx | typeof db = db,
): Promise<CopyNeed[]> {
  const specific = items.filter((item) => item.objektId !== null);
  const anyCopy = items.filter((item) => item.objektId === null);
  const slugsOf = (side: Side) =>
    unique(anyCopy.filter((item) => item.side === side).map((item) => item.collectionSlug));
  const found = await fetchObjekts(specific.map((item) => item.objektId!));
  const elsewhere = specific.filter((item) => {
    const owner = found.get(item.objektId!)?.owner;
    return owner !== undefined && parties.sent?.receivers(item.side).has(owner);
  });
  const early = await sentEarly(elsewhere, parties, tx);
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
  return needs;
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
    if (need.sets && share) {
      const whole = new Set(share.whole.map((set) => set.id));
      // Where serials are hidden, a loose copy can hide from the count that the set's own is gone.
      const broken = [...need.sets.askedByName].filter(([id]) => !whole.has(id));
      if (broken.length > 0) {
        refuseOffer("set_partial", {
          collectionSlugs: unique(broken.flatMap(([, slugs]) => slugs)),
        });
      }
    }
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
