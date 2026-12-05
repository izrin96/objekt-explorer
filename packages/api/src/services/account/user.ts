import { db } from "@repo/db";
import { user as userSchema } from "@repo/db/auth-schema";
import { tradePost } from "@repo/db/schema";
import { fetchUserProfiles } from "@repo/lib/server/user";
import { eq } from "drizzle-orm";
import type * as z from "zod";

import type {
  CurrentUserOutput,
  offerRulesInputSchema,
  updateAccountInputSchema,
} from "../../schemas/user";
import { fetchOwnedLists } from "../list/read";
import { lockTradeLists } from "../list/shared";
import { loadIdentities } from "./identities";
import { getSession } from "./session";

export async function getCurrentUser(): Promise<CurrentUserOutput> {
  const session = await getSession();
  if (!session) return null;

  const [lists, profiles, identities] = await Promise.all([
    fetchOwnedLists("userId", session.user.id),
    fetchUserProfiles(session.user.id),
    loadIdentities([session.user.id]),
  ]);

  return {
    user: session.user,
    lists,
    profiles,
    defaultAddress: identities.get(session.user.id)?.identity.address ?? null,
  };
}

export async function updateAccount(
  userId: string,
  input: z.infer<typeof updateAccountInputSchema>,
) {
  await writeUser(userId, {
    name: input.name,
    showSocial: input.showSocial,
    showOnline: input.showOnline,
    onlyWantedOffers: input.onlyWantedOffers,
    allowCollectionAsks: input.allowCollectionAsks,
    image: input.removePic ? null : undefined,
    removeImage: input.removePic,
  });
}

export async function setOfferRules(userId: string, input: z.infer<typeof offerRulesInputSchema>) {
  if (Object.values(input).every((value) => value === undefined)) return;
  await writeUser(userId, {
    onlyWantedOffers: input.onlyWantedOffers,
    allowCollectionAsks: input.allowCollectionAsks,
  });
}

/**
 * One `UPDATE "user"`. A sent `onlyWantedOffers` also sets `open_to_offers` to its inverse on every
 * row of the user's, in one transaction, in the order every writer takes: the user row, then
 * `lockTradeLists` (a post writer inserts rows only under it), then the rows.
 */
async function writeUser(userId: string, set: Partial<typeof userSchema.$inferInsert>) {
  if (set.onlyWantedOffers === undefined) {
    await db.update(userSchema).set(set).where(eq(userSchema.id, userId));
    return;
  }
  const openToOffers = !set.onlyWantedOffers;
  await db.transaction(async (tx) => {
    await tx.update(userSchema).set(set).where(eq(userSchema.id, userId));
    await lockTradeLists(tx, userId);
    await tx.update(tradePost).set({ openToOffers }).where(eq(tradePost.userId, userId));
  });
}
