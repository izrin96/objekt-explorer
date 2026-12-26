type Filed = {
  profileAddress: string | null;
  profileSlug: string | null;
  userAddress: { userId: string | null } | null;
};

/**
 * A list as others see it. An unlinked address keeps its row and may be another account's by now, so
 * a list whose owner no longer holds its profile is filed under none.
 */
export function withoutLostProfile<T extends Filed>(list: T, ownerId: string | null): T {
  if (!list.userAddress || list.userAddress.userId === ownerId) return list;
  return { ...list, profileAddress: null, profileSlug: null, userAddress: null };
}
