/**
 * Which unapplied `address_map` entries one run of the `address-map` job takes (openspec
 * `address-map-auto-apply`, design Decision 4).
 */

type Entry = { abstract_address: string };

/**
 * `entries` oldest first; `hotChanges` the `change` column of `squid_processor.hot_change_log` as
 * text. An entry waits while any hot change names its Abstract address: as the id of the entry's
 * own insert, or as the previous owner of an objekt changed in a hot block. A fork would undo
 * either after the entry was stamped, leaving history rewritten for an entry that is gone, or an
 * objekt back under the Abstract address with nothing left to move it.
 *
 * Entries in `failing` (Abstract addresses that keep failing) go last, in their own order, so a
 * run's cap is never spent on them while an entry that can be applied waits behind.
 */
export function pickEntries<T extends Entry>(
  entries: readonly T[],
  hotChanges: readonly string[],
  cap: number,
  failing: ReadonlySet<string> = new Set(),
) {
  const hot = hotChanges.map((change) => change.toLowerCase());
  const settled = entries.filter((entry) => {
    const address = entry.abstract_address.toLowerCase();
    return !hot.some((change) => change.includes(address));
  });
  const isFailing = (entry: T) => failing.has(entry.abstract_address.toLowerCase());
  const ordered = [...settled.filter((e) => !isFailing(e)), ...settled.filter(isFailing)];
  return { take: ordered.slice(0, cap), waiting: entries.length - settled.length };
}
