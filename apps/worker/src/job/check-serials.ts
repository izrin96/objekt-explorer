import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { cosmoObjekt } from "@repo/db/schema";
import { objektWriteModes } from "@repo/lib/cosmo-objekt-writes";
import { count, eq, gt, isNotNull, sql } from "drizzle-orm";

import { log } from "@/lib/log";
import { findWrongSerials, type SerialCheckInput, wrongSerialsReport } from "@/lib/serial-check";

const checkLog = log("serial-check");

export async function checkSerials() {
  const confirmedReads = await db
    .select({
      tokenId: cosmoObjekt.tokenId,
      slug: cosmoObjekt.slug,
      objektNo: cosmoObjekt.objektNo,
      due: cosmoObjekt.serialDue,
      checkedAt: cosmoObjekt.serialCheckedAt,
      observedAt: cosmoObjekt.observedAt,
    })
    .from(cosmoObjekt)
    // the bare column matches cosmo_objekt_confirmed_idx's predicate
    .where(sql`${cosmoObjekt.serialEligible}`);

  const shown = await readShownSerials(confirmedReads.map((r) => r.tokenId));
  const wrong = findWrongSerials(
    { ...shown, confirmedReads },
    objektWriteModes(process.env.COSMO_OBJEKT_WRITES),
    Date.now(),
  );
  const report = wrongSerialsReport(wrong);
  if (report) checkLog.error(report);
  else {
    checkLog.info(
      `none wrong: compared ${wrong.comparedReads} of ${confirmedReads.length} Cosmo reads`,
    );
  }
}

function readShownSerials(readIds: string[]): Promise<Omit<SerialCheckInput, "confirmedReads">> {
  return indexer.transaction(
    async (tx) => {
      await tx.execute(sql`SET LOCAL statement_timeout = '5min'`);

      const zeros = await tx
        .select({ tokenId: objekts.id, slug: collections.slug, mintedAt: objekts.mintedAt })
        .from(objekts)
        .innerJoin(collections, eq(collections.id, objekts.collectionId))
        .where(eq(objekts.serial, 0));

      const readRows = await tx
        .select({ id: objekts.id, serial: objekts.serial, onOffline: collections.onOffline })
        .from(objekts)
        .innerJoin(collections, eq(collections.id, objekts.collectionId))
        .where(sql`${objekts.id} = any(${sql.param(readIds)}::text[])`);

      const repeats = await tx
        .select({ collectionId: objekts.collectionId, serial: objekts.serial })
        .from(objekts)
        .where(gt(objekts.serial, 0))
        .groupBy(objekts.collectionId, objekts.serial)
        .having(gt(count(), 1));
      const repeatHolders = await tx
        .select({
          tokenId: objekts.id,
          slug: collections.slug,
          serial: objekts.serial,
          mintedAt: objekts.mintedAt,
        })
        .from(objekts)
        .innerJoin(collections, eq(collections.id, objekts.collectionId))
        .where(
          sql`(${objekts.collectionId}, ${objekts.serial}) in (
            select * from unnest(
              ${sql.param(repeats.map((r) => r.collectionId))}::uuid[],
              ${sql.param(repeats.map((r) => r.serial))}::int[]))`,
        );

      const anchored = await tx
        .select({ anchors: collections.serialAnchors })
        .from(collections)
        .where(isNotNull(collections.serialAnchors));

      return {
        zeros,
        shownOfReads: new Map(readRows.map(({ id, ...shown }) => [id, shown])),
        repeatHolders,
        anchors: anchored.flatMap((c) => c.anchors ?? []),
      };
    },
    { accessMode: "read only", isolationLevel: "repeatable read" },
  );
}
