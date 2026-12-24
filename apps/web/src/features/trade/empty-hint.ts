export function isScopeChecked(scopeNarrowed: boolean, search: { person?: string; slug?: string }) {
  return scopeNarrowed && search.person === undefined && search.slug === undefined;
}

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
