import { db } from "@repo/db";
import { account, session } from "@repo/db/auth-schema";
import {
  lists,
  messagePref,
  notification,
  notificationPref,
  report,
  tradePost,
  user,
  userAddress,
} from "@repo/db/schema";
import { eq, sql } from "drizzle-orm";

import { deletionBlockers, refusalOf } from "../../lib/account-deletion";
import { ownBannerKey } from "../../lib/banner-key";
import { disconnectUser } from "../../realtime";
import { revokeSessionsOf, signOutSealed, type SealedSession } from "../cosmo-session/sessions";
import { lockTradeLists } from "../list/shared";
import { audit, openReportsOf } from "../moderation/core";
import { bumpSafetyVersions } from "../moderation/safety-cache";
import { cancelOpenOffers, offersOf, publishCancelled } from "../offer/cancel";
import { deleteFileFromBucket, S3_BUCKET, S3_PUBLIC_URL } from "../s3";
import { lockAddresses, recordLinkEvents } from "./cosmo-link";
import { deletionState, refusalError } from "./delete";

const DELETED_ACCOUNT_NAME = "Deleted account";

/**
 * `self` is a user deleting their own account. Admin removal usually follows a ban, so only
 * `self` is refused on a sanction and writes the `account_deleted` audit entry.
 */
export async function anonymizeUser(userId: string, { self }: { self: boolean }) {
  let revoked: SealedSession[] = [];
  const { cancelled, banners } = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT 1 FROM "user" WHERE id = ${userId} FOR NO KEY UPDATE`);
    const result = await cancelOpenOffers(tx, offersOf(userId), "account_deleted");
    const blockers = deletionBlockers({ ...(await deletionState(tx, userId)), now: new Date() });
    const refusal = refusalOf(self ? blockers : blockers.filter((b) => b.kind === "trade"));
    if (refusal) throw refusalError(refusal);
    if (self) {
      const open = await tx.select({ id: report.id }).from(report).where(openReportsOf(userId));
      await audit(tx, {
        actorId: userId,
        action: "account_deleted",
        targetUserId: userId,
        reportIds: open.map((row) => row.id),
        detail: { openReports: open.length },
      });
    }
    await tx
      .update(user)
      .set({
        name: DELETED_ACCOUNT_NAME,
        email: `${userId}@deleted.invalid`,
        emailVerified: false,
        image: null,
        username: null,
        displayUsername: null,
        discord: null,
        twitter: null,
        showSocial: false,
        deletedAt: new Date(),
      })
      .where(eq(user.id, userId));
    // a login left behind signs back in to this account, and can't be linked to another one
    await tx.delete(session).where(eq(session.userId, userId));
    await tx.delete(account).where(eq(account.userId, userId));
    const held = await tx
      .select({ address: userAddress.address, bannerImgUrl: userAddress.bannerImgUrl })
      .from(userAddress)
      .where(eq(userAddress.userId, userId));
    await lockAddresses(
      tx,
      held.map((row) => row.address),
    );
    const unlinked = await tx
      .update(userAddress)
      .set({ userId: null, isDefault: false, bannerImgUrl: null, bannerImgType: null, bio: null })
      .where(eq(userAddress.userId, userId))
      .returning({ address: userAddress.address });
    await recordLinkEvents(
      tx,
      unlinked.map((row) => ({
        address: row.address,
        userId,
        event: "unlinked" as const,
        reason: "account_deleted" as const,
      })),
    );
    await lockTradeLists(tx, userId);
    // posts first: a post on two of the lists, with offers updated above (cancelled), fails
    // offer_post_id's check when one lists delete cascades to the offers along two paths
    await tx.delete(tradePost).where(eq(tradePost.userId, userId));
    await tx.delete(lists).where(eq(lists.userId, userId));
    await tx.delete(notification).where(eq(notification.userId, userId));
    await tx.delete(notificationPref).where(eq(notificationPref.userId, userId));
    await tx.delete(messagePref).where(eq(messagePref.userId, userId));
    revoked = await revokeSessionsOf(tx, userId);
    return { cancelled: result, banners: held };
  });
  if (revoked.length > 0) void signOutSealed(revoked);
  await publishCancelled(cancelled);
  await bumpSafetyVersions([userId]);
  await disconnectUser(userId);

  for (const { address, bannerImgUrl } of banners) {
    const key = bannerImgUrl && ownBannerKey(bannerImgUrl, S3_PUBLIC_URL, address);
    if (!key) continue;
    try {
      await deleteFileFromBucket(S3_BUCKET, key);
    } catch (error) {
      console.error("Failed to delete banner of deleted account:", key, error);
    }
  }
}
