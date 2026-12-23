import type { RuleCollection } from "@repo/api/schemas/list-rule";
import {
  collectionsKey,
  linkedAddresses,
  readRule,
  ruleCollections,
  ruleEntriesDiffer,
  syncRuleEntries,
} from "@repo/api/services/list/rules/expand";
import { db } from "@repo/db";
import { listRule, lists } from "@repo/db/schema";
import { bumpRuleVersion } from "@repo/lib/server/list-touch";
import { asc, eq, gt } from "drizzle-orm";

import { heartbeat, log } from "../lib/log";
import { redis } from "../lib/redis";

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
        })
        .from(listRule)
        .innerJoin(lists, eq(lists.id, listRule.listId))
        .where(gt(listRule.id, after))
        .orderBy(asc(listRule.id))
        .limit(PAGE_SIZE);
      if (page.length === 0) break;
      after = page.at(-1)!.id;

      for (const { id, listId, userId, updatedAt, ...def } of page) {
        const key = collectionsKey(def);
        if (!collections.has(key)) collections.set(key, ruleCollections(def));
        if (!addresses.has(userId)) addresses.set(userId, linkedAddresses(userId));

        rules += 1;
        try {
          // together, so a rejection of either is handled before the other settles
          const [owned, described] = await Promise.all([
            addresses.get(userId)!,
            collections.get(key)!,
          ]);
          const reading = await readRule(def, owned, described);
          if (
            (await ruleEntriesDiffer(id, reading.slugs)) &&
            (await syncRuleEntries(id, reading.slugs, updatedAt))
          ) {
            changed += 1;
            changedLists.add(listId);
            // now, not at the end: the alert job looks back only minutes for these entries
            await bumpRuleVersion(redis, userId);
            refreshLog.debug(`rule ${id}: ${reading.canMatch} can match`);
          }
        } catch (error) {
          failed += 1;
          firstError ??= error;
          refreshLog.debug(`rule ${id}: refresh failed: ${String(error)}`);
        }
      }
      if (page.length < PAGE_SIZE) break;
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
