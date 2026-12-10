import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { and, eq, notInArray, sql } from "drizzle-orm";

import { loadOnlineConfirmedSerials } from "@/job/confirmed-serials";
import { writeSerialUpdates } from "@/job/serial-batches";
import { onlineAnchors } from "@/lib/online-anchors";
import { preAssignedCollections as excludeCollections } from "@/lib/serial-constants";
import { computeOnlineSerials, V1_CUTOFF_MS } from "@/lib/serial-math";

const APPLY = process.argv.includes("--apply");

type ObjektRow = { id: string; serial: number; mintedAt: string };

/**
 * Default dry-run; `--apply` writes. Run it with the worker's
 * `COSMO_OBJEKT_WRITES`, or it drops the online anchors.
 */
async function main() {
  console.log(
    APPLY
      ? "[check-serial-order] APPLY mode — will WRITE"
      : "[check-serial-order] dry-run (pass --apply to write)",
  );

  const onlineCollections = await indexer
    .select({ id: collections.id, slug: collections.slug, manual: collections.serialAnchors })
    .from(collections)
    .where(
      and(eq(collections.onOffline, "online"), notInArray(collections.slug, excludeCollections)),
    );

  console.log(`[check-serial-order] Scanning ${onlineCollections.length} online collections`);

  let cleanCollections = 0;
  let collectionsFlagged = 0;
  let collectionsFixed = 0;
  let totalUpdated = 0;

  let scanned = 0;
  for (const { id, slug, manual } of onlineCollections) {
    scanned++;
    if (scanned % 100 === 0 || scanned === onlineCollections.length) {
      console.log(`[check-serial-order] progress ${scanned}/${onlineCollections.length}`);
    }

    const rows: ObjektRow[] = await indexer
      .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
      .from(objekts)
      .where(
        and(
          eq(objekts.collectionId, id),
          sql`${objekts.mintedAt} <= ${new Date(Date.now() - 120 * 1000).toISOString()}`,
        ),
      );

    if (rows.length === 0) continue;

    const sorted = rows.toSorted((a, b) => parseInt(a.id) - parseInt(b.id));
    const isNew = sorted.every((o) => o.serial === 0);
    const headSkip = !isNew && sorted[0]!.serial === 0;

    const merge = onlineAnchors(
      await loadOnlineConfirmedSerials(slug),
      sorted,
      headSkip,
      manual ?? [],
    );
    if (merge.conflicts.length > 0) {
      console.log(`  ⚠️  ${slug}: ${merge.conflicts.length} confirmed serial(s) conflict, unused`);
    }
    const { updates } = computeOnlineSerials(sorted, V1_CUTOFF_MS, headSkip, merge.anchors);

    if (updates.length === 0) {
      cleanCollections++;
      continue;
    }

    collectionsFlagged++;
    const byId = new Map(sorted.map((o) => [o.id, o.serial] as const));

    console.log(`\n[${slug}] (${sorted.length} objekts)`);
    console.log(`  🔧 ${updates.length} objekt(s) to re-serial:`);
    for (const u of updates.slice(0, 20)) {
      console.log(`     token ${u.id}: ${byId.get(u.id)} → ${u.newSerial}`);
    }
    if (updates.length > 20) console.log(`     … +${updates.length - 20} more`);

    if (APPLY) {
      await writeSerialUpdates(updates);
      collectionsFixed++;
      totalUpdated += updates.length;
      console.log(`  ✅ applied ${updates.length} update(s)`);
    }
  }

  console.log(`\n=== Summary ===`);
  console.log(`Collections scanned:  ${onlineCollections.length}`);
  console.log(`Clean (no changes):   ${cleanCollections}`);
  console.log(`Collections flagged:  ${collectionsFlagged}`);
  if (APPLY) {
    console.log(`Collections fixed:    ${collectionsFixed} (${totalUpdated} serials rewritten)`);
  } else {
    console.log(`(dry-run — nothing written. re-run with --apply to fix)`);
  }

  if (collectionsFlagged === 0) {
    console.log("\n✅ All online post-cutoff serials already match tokenId rank.");
  }
}

await main();
