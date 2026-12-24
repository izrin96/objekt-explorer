/** Whether For you checked only the selected artists: a `person` or `slug` read ignores the selection. */
export function isScopeChecked(scopeNarrowed: boolean, search: { person?: string; slug?: string }) {
  return scopeNarrowed && search.person === undefined && search.slug === undefined;
}

/** Which hint For you shows when nothing matches under Any or Mutual. */
export function matchHintOf({
  mutual,
  narrowed,
  nothingListed,
  typed,
}: {
  mutual: boolean;
  narrowed: boolean;
  nothingListed: boolean;
  typed: boolean;
}): "nothing_listed" | "scope_checked" | "type" | "mutual" | "any" {
  if (mutual && !narrowed) return "mutual";
  if (nothingListed) return "nothing_listed";
  if (narrowed) return "scope_checked";
  if (mutual) return "mutual";
  return typed ? "type" : "any";
}
