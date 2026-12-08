import { fetchByNickname, fetchUserProfile } from "@repo/cosmo/server/user";
import { db } from "@repo/db";
import { type UserAddress, userAddress } from "@repo/db/schema";
import { Addresses, isAddress } from "@repo/lib";
import { addressChange } from "@repo/lib/address-change";
import { cacheUsers } from "@repo/lib/server/user";
import { and, eq, sql } from "drizzle-orm";
import type { FetchError } from "ofetch";

import { serverEnv } from "../env";
import { isMessageable, toMessagePref } from "../lib/chat-rules";
import { refuse } from "../lib/refuse";
import { HOUR_MS } from "../lib/time";
import type { ProfilePreview, PublicProfile, PublicUser } from "../schemas/profile";
import type { User } from "./account/auth";
import { blockedByViewer, messageBarred } from "./moderation/safety";
import { fetchOwnerSummary } from "./objekt/catalog";
import { moveProfileAddress } from "./profile-move";
import { getCache, redis, redisFailOpen, redisTry } from "./redis";
import { reputationOf } from "./reputation";
import { getAccessToken } from "./token";

/** the signed-in user has linked this Cosmo address */
export async function assertProfileOwned(address: string, userId: string) {
  const count = await db.$count(
    userAddress,
    and(eq(userAddress.address, address), eq(userAddress.userId, userId)),
  );

  if (count < 1) {
    refuse("FORBIDDEN", "profile_not_linked", "This Cosmo is not linked with your account");
  }
}

async function safeFetchByNickname(identifier: string) {
  return fetchByNickname(identifier).catch((error: FetchError<{ error: { code: string } }>) => {
    if (error.data?.error?.code === "USER_NOT_FOUND") {
      return null;
    }
    return undefined;
  });
}

/**
 * `cosmoId` when that Cosmo account now uses `address`, null when it does not or no longer exists,
 * undefined when Cosmo could not be asked. By-nickname answers carry no numeric id, so the account
 * is read by the id cached for it.
 */
async function cosmoIdAt(cosmoId: number, address: string) {
  try {
    const { accessToken } = await getAccessToken();
    // profiles are artist-scoped, but nickname and address are the same for every artist
    const profile = await fetchUserProfile(accessToken, cosmoId, "artms", serverEnv.COSMO_KEY);
    return profile.address.toLowerCase() === address.toLowerCase() ? profile.id : null;
  } catch (error) {
    const code = (error as FetchError<{ error?: { code?: string } }>).data?.error?.code;
    return code === "USER_NOT_FOUND" ? null : undefined;
  }
}

async function touchLastCheck(nickname: string) {
  await db
    .update(userAddress)
    .set({ lastCosmoCheck: sql`'now'` })
    .where(eq(userAddress.nickname, nickname));
}

export function toPublicUser(user: User): PublicUser {
  return {
    name: user.name,
    image: user.image ?? null,
    discord: user.showSocial && user.discord ? user.discord : null,
    twitter: user.showSocial && user.twitter ? user.twitter : null,
  };
}

function toPublicProfile(profile: UserAddress, user: User | null): PublicProfile {
  return {
    verified: user !== null,
    address: profile.address,
    nickname: profile.nickname,
    bannerImgType: profile.bannerImgType,
    bannerImgUrl: profile.bannerImgUrl,
    gridColumns: profile.gridColumns,
    user: user ? toPublicUser(user) : null,
  };
}

type ProfileUser = User & { messagePref: { allow: string } | null };

/** The profile page's read: the public profile plus whether it offers Message to the viewer. */
async function toProfilePage(profile: UserAddress, user: ProfileUser | null, currentUser?: User) {
  const shown = toPublicProfile(profile, user);
  if (!user) return { ...shown, messageable: false };
  const own = user.id === currentUser?.id;
  // a blocked pair sees no button at all, as with Nobody, rather than a refusal
  const viewerId = currentUser?.id;
  const [reputation, barred, blockedByMe] = await Promise.all([
    reputationOf([user.id]),
    own ? false : messageBarred(viewerId, user.id),
    own || !viewerId ? false : blockedByViewer(viewerId, user.id),
  ]);
  return {
    ...shown,
    userId: user.id,
    reputation: reputation.get(user.id),
    bio: profile.bio,
    blockedByMe,
    messageable: !own && !barred && isMessageable(toMessagePref(user.messagePref)),
  };
}

/** The hover card: database only, so a hover never asks Cosmo or writes a row. */
export async function fetchProfilePreview(input: string): Promise<ProfilePreview> {
  const address = input.toLowerCase();
  const row = await db.query.userAddress.findFirst({
    with: { user: true },
    where: { address },
    orderBy: { id: "desc" },
  });
  const profile = row ? toPublicProfile(row, row.user) : { address, nickname: null };

  // Spin holds too many tokens to count on a hover
  if (address === Addresses.SPIN) return { ...profile, counts: null };

  const counts = await getCache(`profile-preview:${address}`, 300, () =>
    fetchOwnerSummary(address),
  );
  return { ...profile, counts };
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** `retried` marks the lookup made after caching a user, so a failed cache write cannot loop */
export async function fetchUserByIdentifier(
  rawIdentifier: string,
  currentUser?: User,
  retried = false,
): Promise<PublicProfile | undefined> {
  if (!rawIdentifier) return undefined;

  const identifier = safeDecode(rawIdentifier);
  const identifierIsAddress = isAddress(identifier);

  const cachedUser = await db.query.userAddress.findFirst({
    with: {
      user: { with: { messagePref: true } },
    },
    where: {
      [identifierIsAddress ? "address" : "nickname"]: identifier,
    },
    orderBy: {
      id: "desc",
    },
  });

  if (cachedUser) {
    // double check address with cosmo if last check more than 1 hour
    const needsCheck =
      !cachedUser.lastCosmoCheck ||
      Date.now() - new Date(cachedUser.lastCosmoCheck).getTime() > HOUR_MS;

    if (needsCheck && cachedUser.nickname && (await claimCosmoCheck(cachedUser.nickname))) {
      const user = await safeFetchByNickname(cachedUser.nickname);

      if (user) {
        // address changes
        if (user.address.toLowerCase() !== cachedUser.address.toLowerCase()) {
          await touchLastCheck(cachedUser.nickname);

          const cachedCosmoId = cachedUser.cosmoId;
          const fetchedCosmoId =
            cachedCosmoId === null ? null : await cosmoIdAt(cachedCosmoId, user.address);

          // splitting clears the old row's cosmo_id, so a Cosmo outage waits for the next check
          // rather than losing the id that a later move needs
          if (fetchedCosmoId === undefined) {
            return toProfilePage(cachedUser, cachedUser.user, currentUser);
          }

          const moved =
            cachedCosmoId !== null &&
            addressChange({ cachedCosmoId, fetchedCosmoId }) === "move" &&
            (await moveProfileAddress({
              id: cachedUser.id,
              from: cachedUser.address,
              to: user.address,
              nickname: user.nickname,
              cosmoId: cachedCosmoId,
            }));

          if (!moved) {
            await cacheUsers([
              {
                address: user.address,
                nickname: user.nickname,
              },
            ]);
          }

          return fetchUserByIdentifier(identifier, currentUser, true);
        }

        // no changes, update last check
        await touchLastCheck(cachedUser.nickname);

        return toProfilePage(cachedUser, cachedUser.user, currentUser);
      }

      // nickname not found, unbind
      if (user === null) {
        await db
          .update(userAddress)
          .set({ nickname: null, cosmoId: null, lastCosmoCheck: null })
          .where(eq(userAddress.nickname, cachedUser.nickname));

        return undefined;
      }

      // api down, check again in next hour
      await touchLastCheck(cachedUser.nickname);
    }

    return toProfilePage(cachedUser, cachedUser.user, currentUser);
  }

  if (identifierIsAddress) {
    return {
      address: identifier,
      nickname: null,
    };
  }

  // the user was just cached and still is not found, so Cosmo is not asked again
  if (retried) return undefined;

  // a nickname Cosmo does not know is remembered, so random /@nickname visits do not each reach it
  const notFoundKey = `profile:nickname-missing:${identifier.toLowerCase()}`;
  if (await redisFailOpen("nickname missing", () => redis.get(notFoundKey))) return undefined;

  const user = await safeFetchByNickname(identifier);
  if (!user) {
    if (user === null) {
      await redisFailOpen("nickname missing", () => redis.set(notFoundKey, "1", "EX", 60));
    }
    return undefined;
  }

  await cacheUsers([
    {
      address: user.address,
      nickname: user.nickname,
    },
  ]);

  return (
    (await fetchUserByIdentifier(identifier, currentUser, true)) ?? {
      address: user.address,
      nickname: user.nickname,
    }
  );
}

/** One of the caller's own profiles, for its edit dialog; refuses one they don't hold. */
export async function fetchOwnedProfile(address: string, userId: string) {
  const profile = await db.query.userAddress.findFirst({
    columns: {
      nickname: true,
      address: true,
      bannerImgUrl: true,
      bannerImgType: true,
      gridColumns: true,
      bio: true,
    },
    where: { address, userId },
    orderBy: {
      id: "desc",
    },
  });

  if (!profile) {
    refuse("NOT_FOUND", "profile_not_found", "Profile not found or not linked with this account");
  }

  return profile;
}

/** One visit per nickname asks Cosmo each 30 s; the rest return the stored profile. Redis down: everyone checks. */
async function claimCosmoCheck(nickname: string) {
  const claim = await redisTry("profile check", () =>
    redis.set(`profile-check:${nickname.toLowerCase()}`, "1", "NX", "EX", "30"),
  );
  return !claim.ok || claim.value !== null;
}

/** An omitted field keeps its stored value; a new banner stamps `banner_updated_at`. */
export async function updateProfile(
  address: string,
  userId: string,
  {
    bannerImgUrl,
    bannerImgType,
    gridColumns,
    bio,
  }: Partial<Pick<UserAddress, "bannerImgUrl" | "bannerImgType" | "gridColumns" | "bio">>,
) {
  // The row lock hands concurrent edits one after another, so each reads the banner the last one
  // left and only one of them deletes any given file.
  return db.transaction(async (tx) => {
    const where = and(eq(userAddress.address, address), eq(userAddress.userId, userId));
    const [previous] = await tx
      .select({ bannerImgUrl: userAddress.bannerImgUrl })
      .from(userAddress)
      .where(where)
      .for("update");

    await tx
      .update(userAddress)
      .set({
        bannerImgUrl,
        bannerImgType,
        gridColumns,
        bio,
        bannerUpdatedAt: bannerImgUrl !== undefined ? sql`'now'` : undefined,
      })
      .where(where);

    return previous?.bannerImgUrl ?? null;
  });
}
