import { REPRINTED_SLUGS_KEY, REPRINTED_SLUGS_TTL_SECONDS } from "@repo/api/lib/reprinted-slugs";
import type { RuleCollection } from "@repo/api/schemas/list-rule";
import { lockList } from "@repo/api/services/list/lock";
import {
  collectionsKey,
  linkedAddresses,
  readRule,
  ruleCollections,
  ruleEntriesDiffer,
  syncRuleEntries,
} from "@repo/api/services/list/rules/expand";
import { reprintedSlugs } from "@repo/api/services/objekt/reprint";
import { db } from "@repo/db";
import { listRule, lists } from "@repo/db/schema";
import { seasonHasReprints } from "@repo/lib/reprint";
import { bumpRuleVersion } from "@repo/lib/server/list-touch";
import { and, asc, eq, gt } from "drizzle-orm";

import { heartbeat, log } from "../lib/log";
import { redis } from "../lib/redis";
import { dialogNeedsRead, reprintedForRun } from "../lib/reprinted-slugs";

const PAGE_SIZE = 200;

const refreshLog = log("refresh-list-rules");
const refreshBeat = heartbeat(refreshLog);

export async function refreshListRules() {
  refreshBeat.count("runs");
  const collections = new Map<string, Promise<RuleCollection[]>>();
  const addresses = new Map<string, Promise<string[]>>();
  const changedLists = new Set<number>();
  let rules = 0;
  let changed = 0;
  let failed = 0;
  let firstError: unknown = null;
  let after = 0;
  let rsRules = 0;
  const reprintedNow = reprintedForRun({
    read: reprintedSlugs,
    keep: (slugs) =>
      redis.set(REPRINTED_SLUGS_KEY, JSON.stringify(slugs), "EX", REPRINTED_SLUGS_TTL_SECONDS),
    warn: refreshLog.warn,
  });

  try {
    for (;;) {
      const page = await db
        .select({
          id: listRule.id,
          listId: listRule.listId,
          userId: lists.userId,
          updatedAt: listRule.updatedAt,
          kind: listRule.kind,
          artist: listRule.artist,
          season: listRule.season,
          collectionNo: listRule.collectionNo,
          class: listRule.class,
          editions: listRule.editions,
          members: listRule.members,
          prio: listRule.prio,
          skipOwned: listRule.skipOwned,
          version: listRule.version,
        })
        .from(listRule)
        .innerJoin(lists, eq(lists.id, listRule.listId))
        .where(gt(listRule.id, after))
        .orderBy(asc(listRule.id))
        .limit(PAGE_SIZE);
      if (page.length === 0) break;
      after = page.at(-1)!.id;

      for (const { id, listId, userId, updatedAt, ...def } of page) {
        rules += 1;
        try {
          if (def.version !== null && !seasonHasReprints(def.artist, def.season)) {
            def.version = null;
            await dropVersion(id, listId, updatedAt);
          }
          const key = collectionsKey(def);
          if (!collections.has(key)) collections.set(key, ruleCollections(def));
          if (!addresses.has(userId)) addresses.set(userId, linkedAddresses(userId));
          const isRs = def.version === "reprint";
          if (isRs) rsRules += 1;
          // together, so a rejection of any is handled before the others settle
          const [owned, described, reprinted] = await Promise.all([
            addresses.get(userId)!,
            collections.get(key)!,
            isRs ? reprintedNow() : undefined,
          ]);
          if (reprinted === null) continue;
          const { wants, canMatch } = await readRule(def, owned, {
            collections: described,
            reprinted,
          });
          const rule = { id, listId, version: def.version };
          if (
            (await ruleEntriesDiffer(rule, wants)) &&
            (await syncRuleEntries(rule, wants, updatedAt))
          ) {
            changed += 1;
            changedLists.add(listId);
            await bumpRuleVersion(redis, userId);
            refreshLog.debug(`rule ${id}: ${canMatch} can match`);
          }
        } catch (error) {
          failed += 1;
          firstError ??= error;
          refreshLog.debug(`rule ${id}: refresh failed: ${String(error)}`);
        }
      }
      if (page.length < PAGE_SIZE) break;
    }

    if (rsRules === 0 && dialogNeedsRead(await redis.ttl(REPRINTED_SLUGS_KEY))) {
      await reprintedNow();
    }

    refreshBeat.count("rules", rules);
    refreshBeat.count("failed", failed);
    if (changed > 0) {
      refreshLog.info(`${changed} of ${rules} rules changed entries on ${changedLists.size} lists`);
    }
    if (failed > 0) {
      refreshLog.warn(`${failed} of ${rules} rules not refreshed; first error:`, firstError);
    }
  } finally {
    refreshBeat.flush();
  }
}

/** A web from before versions moves a rule to a season without reprints and leaves its version. */
async function dropVersion(ruleId: number, listId: number, readAt: string) {
  await db.transaction(async (tx) => {
    await lockList(tx, listId);
    await tx
      .update(listRule)
      .set({ version: null })
      .where(and(eq(listRule.id, ruleId), eq(listRule.updatedAt, readAt)));
  });
}
