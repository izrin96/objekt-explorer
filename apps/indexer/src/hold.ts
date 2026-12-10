export type HoldAction = "park" | "record" | "keep-collection";

export function createHold(heldTokens: Iterable<string>) {
  const held = new Set(heldTokens);

  return function decide(
    tokenId: string,
    { known, resolved }: { known: boolean; resolved: boolean },
  ): HoldAction {
    if (held.has(tokenId) || (!known && !resolved)) {
      held.add(tokenId);
      return "park";
    }
    return resolved ? "record" : "keep-collection";
  };
}
