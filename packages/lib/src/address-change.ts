type CosmoId = number | null | undefined;

/**
 * What a nickname refresh does when Cosmo answers the nickname at another address. `move` takes
 * the profile with its lists, pins and locks to the new address; it needs both sides to name the
 * same Cosmo account, since a nickname alone can have passed to someone else, who must not inherit
 * them. Anything less is `split`: the nickname goes to the new address and the old profile keeps the rest.
 */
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
