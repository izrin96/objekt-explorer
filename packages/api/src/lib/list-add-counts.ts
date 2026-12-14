type Counts = { skipped: number; unowned: number; untransferable: number };

/**
 * The counts of an add by token ids to a bound list. Every held token id sent (a repeated one
 * included) is added, already in the list (`skipped`) or untransferable, never two of them.
 */
export function tokenAddCounts(a: {
  requested: number;
  tokenIds: readonly string[];
  held: ReadonlyMap<string, { transferable: boolean }>;
  inserted: number;
}): Counts {
  const heldCount = a.tokenIds.filter((id) => a.held.has(id)).length;
  const untransferable = a.tokenIds.filter((id) => a.held.get(id)?.transferable === false).length;
  return {
    skipped: heldCount - untransferable - a.inserted,
    unowned: a.requested - heldCount,
    untransferable,
  };
}

/**
 * The counts of an add by collection slugs to a bound list. `untransferable` counts copies;
 * `skipped` counts collections whose transferable copies were all in the list already.
 */
export function collectionAddCounts(a: {
  slugs: readonly string[];
  copies: readonly { slug: string; transferable: boolean }[];
  addedSlugs: ReadonlySet<string | null>;
}): Counts {
  const held = new Set(a.copies.map((copy) => copy.slug));
  const takeable = new Set(a.copies.filter((copy) => copy.transferable).map((copy) => copy.slug));
  return {
    skipped: a.slugs.filter((slug) => takeable.has(slug) && !a.addedSlugs.has(slug)).length,
    unowned: a.slugs.filter((slug) => !held.has(slug)).length,
    untransferable: a.copies.filter((copy) => !copy.transferable).length,
  };
}
