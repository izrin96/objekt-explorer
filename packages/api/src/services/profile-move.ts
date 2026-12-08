import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { addressMap } from "@repo/db/indexer/schema";
import { lists, lockedObjekts, pins, userAddress } from "@repo/db/schema";
import { CACHE_USERS_LOCK } from "@repo/lib/server/user";
import { and, eq, inArray, ne, sql } from "drizzle-orm";

import { lockAddresses } from "./account/cosmo-link";

type ProfileMove = {
  /** the `user_address` row that holds the profile */
  id: number;
  from: string;
  to: string;
  nickname: string;
  cosmoId: number;
};

/**
 * Moves a profile, with its lists, pins and locks, to the address its Cosmo account now uses.
 * False when it did not move (the row changed meanwhile, the new address already has a linked
 * profile, or the write failed), so the caller falls back to splitting.
 */
export async function moveProfileAddress(move: ProfileMove): Promise<boolean> {
  const from = move.from.toLowerCase();
  const to = move.to.toLowerCase();

  let moved: boolean;
  try {
    moved = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${CACHE_USERS_LOCK}::bigint)`);
      // the address locks a link or unlink takes, so none lands on either address mid-move
      await lockAddresses(tx, [from, to]);

      const rows = await tx
        .select({
          id: userAddress.id,
          address: userAddress.address,
          userId: userAddress.userId,
          cosmoId: userAddress.cosmoId,
        })
        .from(userAddress)
        .where(inArray(userAddress.address, [from, to]))
        .for("update");

      const old = rows.find((r) => r.id === move.id && r.address.toLowerCase() === from);
      if (!old || old.cosmoId !== move.cosmoId) return false;

      const existing = rows.find((r) => r.address.toLowerCase() === to);
      if (existing) {
        // deleting a linked row is an unlink, which only cosmo-link.ts and moderation/links.ts write
        if (existing.userId !== null) return false;
        await tx.delete(userAddress).where(eq(userAddress.id, existing.id));
      }

      await tx
        .update(userAddress)
        .set({ nickname: null, cosmoId: null, lastCosmoCheck: null })
        .where(and(eq(userAddress.nickname, move.nickname), ne(userAddress.id, old.id)));

      // the same token pinned or locked under both addresses keeps the old-address row
      await tx
        .delete(pins)
        .where(
          and(
            eq(pins.address, to),
            inArray(
              pins.tokenId,
              tx.select({ tokenId: pins.tokenId }).from(pins).where(eq(pins.address, from)),
            ),
          ),
        );
      await tx
        .delete(lockedObjekts)
        .where(
          and(
            eq(lockedObjekts.address, to),
            inArray(
              lockedObjekts.tokenId,
              tx
                .select({ tokenId: lockedObjekts.tokenId })
                .from(lockedObjekts)
                .where(eq(lockedObjekts.address, from)),
            ),
          ),
        );

      await tx.update(pins).set({ address: move.to }).where(eq(pins.address, from));
      await tx
        .update(lockedObjekts)
        .set({ address: move.to })
        .where(eq(lockedObjekts.address, from));
      await tx.update(lists).set({ profileAddress: move.to }).where(eq(lists.profileAddress, from));

      await tx
        .update(userAddress)
        .set({
          address: move.to,
          nickname: move.nickname,
          cosmoId: move.cosmoId,
          lastCosmoCheck: sql`'now'`,
        })
        .where(eq(userAddress.id, old.id));

      return true;
    });
  } catch (err) {
    console.error("Profile address move failed:", err);
    return false;
  }

  if (moved) {
    // another database, so it cannot join the transaction; the profile has already moved, and
    // the indexer history catches up from the map's next targeted apply or the bulk rewrite
    await indexer
      .insert(addressMap)
      .values({ abstractAddress: from, baseAddress: to, source: "refresh" })
      .onConflictDoNothing()
      .catch((err: unknown) =>
        console.error("address_map insert after a profile move failed:", err),
      );
  }

  return moved;
}
