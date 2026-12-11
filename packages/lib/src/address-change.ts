type CosmoId = number | null | undefined;

export function addressChange({
  cachedCosmoId,
  fetchedCosmoId,
}: {
  cachedCosmoId: CosmoId;
  fetchedCosmoId: CosmoId;
}): "move" | "split" {
  if (cachedCosmoId === null || cachedCosmoId === undefined) return "split";
  return cachedCosmoId === fetchedCosmoId ? "move" : "split";
}

type FoundUser = { id: number; nickname: string; address: string };
type NameHolder = { nickname: string | null; address: string; cosmoId: CosmoId };

/**
 * Caching a found user takes its nickname off every other row, which splits the profile of an
 * account Cosmo moved to a new wallet. Leaves out a user whose name sits at another address on a
 * row of the same Cosmo account, or on a row with no Cosmo id that may be it; a row of another
 * account gave the name up, so that user stays.
 */
export function cacheableUsers<T extends FoundUser>(found: T[], holders: NameHolder[]): T[] {
  const byName = new Map<string, NameHolder[]>();
  for (const holder of holders) {
    if (holder.nickname === null) continue;
    const name = holder.nickname.toLowerCase();
    byName.set(name, [...(byName.get(name) ?? []), holder]);
  }

  return found.filter((user) => {
    const address = user.address.toLowerCase();
    return !(byName.get(user.nickname.toLowerCase()) ?? []).some(
      (holder) =>
        holder.address.toLowerCase() !== address &&
        (holder.cosmoId === null || holder.cosmoId === undefined || holder.cosmoId === user.id),
    );
  });
}
