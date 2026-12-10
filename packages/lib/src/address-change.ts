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
