/**
 *   add <tokenId> <serial> <note…>   add an anchor, or replace the entry on that token
 *   only <tokenId> <serial> <note…>  store a serial for that objekt alone (offline), or replace
 *                                    the entry on that token: no other objekt counts from it
 *   remove <tokenId>                 remove the entry on that token
 *   list [slug]                      print the entries as ready-to-run commands
 *
 * add, only and remove are a dry run by default: they print the collection, the
 * objekt's current serial, the serials that would change and, offline, the ranges
 * an anchor gap would correct. APPLY=1 stores the anchor, those ranges and the
 * collection's serials in one transaction.
 *
 *   bun run --env-file=../../.env src/script/serial-anchor.ts add 29519351 38 "reported on Discord"
 *   APPLY=1 bun run --env-file=../../.env src/script/serial-anchor.ts add 29519351 38 "reported on Discord"
 *   APPLY=1 bun run --env-file=../../.env src/script/serial-anchor.ts remove 29519351
 *   bun run --env-file=../../.env src/script/serial-anchor.ts list [slug]
 *
 * A new anchor is checked against manual anchors and v1 serials only (online:
 * its serial must be above the highest v1 serial), so a confirmed serial
 * (cosmo_objekt) never refuses it. The rewrite also counts the
 * confirmed serials, and offline two of them can set the anchor aside, when
 * this process's COSMO_OBJEKT_WRITES holds `anchors` (offline) or
 * `online-anchors` (online): run it with the worker's value. Of the
 * anchors, only the manual ones are stored.
 * APPLY holds the serial job's lock (`serial-online` or `serial-offline`) while it
 * writes, so a run in flight cannot write the old numbering over it.
 */
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { and, asc, eq, isNotNull, sql } from "drizzle-orm";

import { loadConfirmedSerials, loadOnlineConfirmedSerials } from "@/job/confirmed-serials";
import {
  closeGapsThenMerge,
  sameRanges,
  storeRanges,
  writeSerialUpdates,
} from "@/job/serial-batches";
import { splitStored, type StoredSerial } from "@/lib/cosmo-anchors";
import { tallyDetails, tallyWarning, mergeTally } from "@/lib/merge-tally";
import { checkOnlineManualAnchor, onlineAnchors } from "@/lib/online-anchors";
import { withRedisLock } from "@/lib/redis-lock";
import { preAssignedCollections as excludeCollections } from "@/lib/serial-constants";
import {
  checkManualAnchor,
  checkStoredSerial,
  computeOfflineSerialUpdates,
  computeOnlineSerials,
  V1_CUTOFF_MS,
} from "@/lib/serial-math";

const APPLY = process.env.APPLY === "1";
const LOCK = { ttlMs: 5 * 60 * 1000, refreshMs: 60 * 1000 };
const LOCK_ATTEMPTS = 24;
const LOCK_WAIT_MS = 5000;
const SAMPLE = 10;

function fail(message: string): never {
  console.error(`[serial-anchor] refused: ${message}`);
  process.exit(1);
}

function parseInteger(value: string | undefined, name: string) {
  const n = Number(value);
  if (value === undefined || !Number.isInteger(n)) fail(`${name} must be an integer`);
  return n;
}

async function loadCollection(tokenId: number) {
  const [objekt] = await indexer
    .select({ collectionId: objekts.collectionId })
    .from(objekts)
    .where(eq(objekts.id, String(tokenId)))
    .limit(1);
  if (!objekt?.collectionId) fail(`token ${tokenId} was not found in the indexer`);

  const [collection] = await indexer
    .select({
      id: collections.id,
      slug: collections.slug,
      season: collections.season,
      onOffline: collections.onOffline,
      batches: collections.serialBatches,
      anchors: collections.serialAnchors,
    })
    .from(collections)
    .where(eq(collections.id, objekt.collectionId))
    .limit(1);
  if (!collection) fail(`the collection of token ${tokenId} was not found`);

  const offline =
    collection.onOffline === "offline" || excludeCollections.includes(collection.slug);

  const rows = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(eq(objekts.collectionId, collection.id))
    .orderBy(asc(objekts.id));

  return { collection, offline, rows };
}

function report(
  slug: string,
  tokenId: number,
  currentSerial: number,
  updates: { id: string; newSerial: number }[],
  rows: { id: string; serial: number }[],
) {
  const serialOf = new Map(rows.map((o) => [o.id, o.serial] as const));
  const deltas = updates.map((u) => u.newSerial - serialOf.get(u.id)!);
  console.log(`[serial-anchor] ${slug}: token ${tokenId} currently serial ${currentSerial}`);
  if (updates.length === 0) {
    console.log("[serial-anchor] no serials would change");
    return;
  }
  console.log(
    `[serial-anchor] ${updates.length} serial(s) would change by ${Math.min(...deltas)}..${Math.max(...deltas)}`,
  );
  for (const u of updates.slice(0, SAMPLE)) {
    console.log(`  ${u.id}: ${serialOf.get(u.id)} → ${u.newSerial}`);
  }
  if (updates.length > SAMPLE) console.log(`  (+${updates.length - SAMPLE} more)`);
}

type Row = { id: string; serial: number; mintedAt: string };

async function numbering(
  collection: {
    id: string;
    slug: string;
    season: string;
    batches: { start: number; end: number }[] | null;
  },
  offline: boolean,
  rows: Row[],
  entries: StoredSerial[],
) {
  const tally = mergeTally();
  const { anchors } = splitStored(entries);
  if (offline) {
    const stored = collection.batches ?? [];
    const confirmed = (await loadConfirmedSerials([collection.slug])).get(collection.slug);
    const { batches, merge, closed } = await closeGapsThenMerge(
      collection,
      stored,
      rows,
      entries,
      confirmed,
    );
    tally.record(collection.id, merge);
    return {
      tally,
      gap: closed && { stored, next: closed },
      updates: (current: Row[]) => computeOfflineSerialUpdates(current, batches, merge),
      check: ({ own, ...added }: StoredSerial) =>
        own
          ? checkStoredSerial(rows, batches, added)
          : checkManualAnchor(rows, batches, added, anchors),
    };
  }
  const byToken = (list: Row[]) => list.toSorted((a, b) => Number(a.id) - Number(b.id));
  const sorted = byToken(rows);
  if (sorted.every((o) => o.serial === 0)) fail(`${collection.slug} is not numbered yet`);
  const headSkip = sorted[0]!.serial === 0;
  const merge = onlineAnchors(
    await loadOnlineConfirmedSerials(collection.slug),
    sorted,
    headSkip,
    anchors,
  );
  tally.record(collection.id, merge);
  return {
    tally,
    gap: null,
    updates: (current: Row[]) =>
      computeOnlineSerials(byToken(current), V1_CUTOFF_MS, headSkip, merge.anchors).updates,
    check: ({ own, ...added }: StoredSerial) =>
      own
        ? `${collection.slug} is online; a serial for one objekt alone is offline only`
        : checkOnlineManualAnchor(sorted, headSkip, added, anchors),
  };
}

const kindOf = (entry: StoredSerial) => (entry.own ? "serial for this objekt alone" : "anchor");

async function change(tokenId: number, next: (existing: StoredSerial[]) => StoredSerial[]) {
  const { collection, offline, rows } = await loadCollection(tokenId);
  const existing = collection.anchors ?? [];
  const entries = next(existing);

  const plan = await numbering(collection, offline, rows, entries);
  const warning = tallyWarning(plan.tally);
  if (warning) {
    console.log(`[serial-anchor] ${warning}`);
    for (const line of tallyDetails(plan.tally)) console.log(`  ${line}`);
  }
  const updates = plan.updates(rows);
  const current = rows.find((o) => parseInt(o.id) === tokenId)!;
  const previous = existing.find((a) => a.tokenId === tokenId);
  const added = entries.find((a) => a.tokenId === tokenId);

  console.log(`[serial-anchor] ${collection.slug} is ${offline ? "offline" : "online"}`);
  if (previous) {
    console.log(
      `[serial-anchor] existing ${kindOf(previous)} on ${tokenId}: serial ${previous.serial}`,
    );
  }
  if (added) {
    console.log(`[serial-anchor] new ${kindOf(added)} on ${tokenId}: serial ${added.serial}`);
    const reason = plan.check(added);
    if (reason) fail(reason);
    if (plan.tally.setAside().some((a) => a.tokenId === tokenId)) {
      console.log(
        `[serial-anchor] this anchor would be set aside: the confirmed serials of its batch outvote it`,
      );
    }
  } else if (!previous) {
    fail(`token ${tokenId} has no anchor`);
  }
  if (plan.gap) console.log(`[serial-anchor] closes an anchor gap: ${plan.gap.next.change}`);
  report(collection.slug, tokenId, current.serial, updates, rows);

  if (!APPLY) {
    console.log("[serial-anchor] DRY RUN — nothing written; APPLY=1 to write");
    return;
  }

  const job = offline ? "serial-offline" : "serial-online";
  let wrote = false;
  let stale = false;
  for (let attempt = 0; attempt < LOCK_ATTEMPTS && !wrote; attempt++) {
    if (attempt > 0) await Bun.sleep(LOCK_WAIT_MS);
    wrote = await withRedisLock(`worker:lock:${job}`, { ...LOCK, label: "serial-anchor" }, () =>
      indexer.transaction(async (tx) => {
        const [now] = await tx
          .select({ batches: collections.serialBatches })
          .from(collections)
          .where(eq(collections.id, collection.id));
        stale = !sameRanges(now?.batches ?? [], collection.batches ?? []);
        if (stale) return;
        await tx
          .update(collections)
          .set({ serialAnchors: entries.length > 0 ? entries : null })
          .where(eq(collections.id, collection.id));
        if (plan.gap) await storeRanges(collection.id, plan.gap.stored, plan.gap.next, tx);
        await writeSerialUpdates(updates, tx);
      }),
    );
  }
  if (!wrote) fail(`the ${job} job held its lock for 2 minutes; nothing written, try again`);
  if (stale) fail("the collection's ranges changed since this plan; nothing written, try again");

  const after = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(eq(objekts.collectionId, collection.id))
    .orderBy(asc(objekts.id));
  const remaining = plan.updates(after);
  console.log(
    remaining.length === 0
      ? `[serial-anchor] applied; read back: 0 differences`
      : `[serial-anchor] applied; read back: ${remaining.length} difference(s) remain (a concurrent populate run?)`,
  );
}

async function list(slug: string | undefined) {
  const rows = await indexer
    .select({ slug: collections.slug, anchors: collections.serialAnchors })
    .from(collections)
    .where(
      and(
        isNotNull(collections.serialAnchors),
        sql`jsonb_array_length(${collections.serialAnchors}) > 0`,
        slug ? eq(collections.slug, slug) : undefined,
      ),
    )
    .orderBy(asc(collections.slug));
  for (const c of rows) {
    console.log(`# ${c.slug}`);
    for (const a of c.anchors ?? []) {
      console.log(
        `${a.own ? "only" : "add"} ${a.tokenId} ${a.serial} ${JSON.stringify(a.note)}  # ${a.addedAt}`,
      );
    }
  }
}

const [command, ...args] = process.argv.slice(2);

if (command === "add" || command === "only") {
  const tokenId = parseInteger(args[0], "tokenId");
  const serial = parseInteger(args[1], "serial");
  const note = args.slice(2).join(" ").trim();
  if (!note) fail("a note saying where the report came from is required");
  await change(tokenId, (existing) => [
    ...existing.filter((a) => a.tokenId !== tokenId),
    {
      tokenId,
      serial,
      note,
      addedAt: new Date().toISOString(),
      ...(command === "only" && { own: true as const }),
    },
  ]);
} else if (command === "remove") {
  const tokenId = parseInteger(args[0], "tokenId");
  await change(tokenId, (existing) => existing.filter((a) => a.tokenId !== tokenId));
} else if (command === "list") {
  await list(args[0]);
} else {
  console.error(
    "usage: serial-anchor.ts add|only <tokenId> <serial> <note…> | remove <tokenId> | list [slug]",
  );
  process.exit(1);
}
process.exit(0);
