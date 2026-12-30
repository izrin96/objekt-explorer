import type { ObjektVersion } from "@repo/lib/reprint";

import type { RuleWant } from "../schemas/list-rule";

/**
 * What a rule's entries need to match `wants`: the rows to delete, the wants to insert, and the
 * rows to keep but give another version.
 */
export function ruleEntryDiff<Id>(
  current: readonly { id: Id; slug: string | null; version: ObjektVersion | null }[],
  wants: readonly RuleWant[],
) {
  const wanted = new Map(wants.map((want) => [want.slug, want.version]));
  const have = new Set(current.map((row) => row.slug));
  const stale: Id[] = [];
  const changed: { id: Id; version: ObjektVersion | null }[] = [];
  for (const row of current) {
    const version = row.slug === null ? undefined : wanted.get(row.slug);
    if (version === undefined) stale.push(row.id);
    else if (version !== row.version) changed.push({ id: row.id, version });
  }
  const missing = [...wanted]
    .filter(([slug]) => !have.has(slug))
    .map(([slug, version]) => ({ slug, version }));
  return { stale, missing, changed };
}
