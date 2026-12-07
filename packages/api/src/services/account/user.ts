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
import { bumpTradeVersions } from "../moderation/safety-cache";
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
  await db
    .update(userSchema)
    .set({
      name: input.name,
      showSocial: input.showSocial,
      showOnline: input.showOnline,
      image: input.removePic ? null : undefined,
      removeImage: input.removePic,
    })
    .where(eq(userSchema.id, userId));
  // a General page from before the rules left the account still sends the switch
  if (input.onlyWantedOffers !== undefined) await setEveryPost(userId, input.onlyWantedOffers);
}

/** A tab from before each post held "Open to other offers": its switch sets every post. */
export async function setOfferRules(userId: string, input: z.infer<typeof offerRulesInputSchema>) {
  if (input.onlyWantedOffers === undefined) return;
  await setEveryPost(userId, input.onlyWantedOffers);
}

/**
 * `open_to_offers` to the inverse of the old switch on every post of the user's, under
 * `lockTradeLists`: a post writer inserts rows only under it, so none is missed.
 */
async function setEveryPost(userId: string, onlyWantedOffers: boolean) {
  await db.transaction(async (tx) => {
    await lockTradeLists(tx, userId);
    await tx
      .update(tradePost)
      .set({ openToOffers: !onlyWantedOffers })
      .where(eq(tradePost.userId, userId));
  });
  await bumpTradeVersions([userId]);
}
