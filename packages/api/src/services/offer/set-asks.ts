import type { SetRow } from "../../lib/list-sets";
import type { PlacedAsk } from "../../lib/offer-recipient-rules";
import { checkSets } from "../../lib/offer-sets";
import { fetchSetRows } from "../list/sets";
import { type Addressed, type AllowedEntry, allowedEntries, refuseOffer } from "./core";

export type SetsAtSend = {
  entries: AllowedEntry[];
  sets: SetRow[];
  setIdByAsk: (number | null)[];
  askedByName: Map<number, string[]>;
};

export async function refusePartialSets(
  addressed: Addressed,
  i: { chosen: number | null; entries: readonly AllowedEntry[]; asks: readonly PlacedAsk[] },
): Promise<SetsAtSend | null> {
  const inSet = i.entries.find((entry) => entry.listId === i.chosen && entry.setId !== null);
  if (!inSet) return null;
  const [entries, sets] = await Promise.all([
    allowedEntries(addressed, undefined, inSet.listSlug),
    fetchSetRows({ listIds: [inSet.listId] }),
  ]);
  const checked = checkSets({
    asks: i.asks.map(({ item, keptFromOffer }) => ({
      collectionSlug: item.collectionSlug,
      objektId: item.objektId,
      setId: item.setId,
      kept: keptFromOffer,
    })),
    entries,
    sets,
    hideSerial: inSet.hideSerial,
  });
  if (!checked.ok) {
    refuseOffer("set_partial", {
      objektIds: checked.objektIds,
      collectionSlugs: checked.collectionSlugs,
    });
  }
  const { setIdByAsk } = checked;
  const askedByName = new Map<number, string[]>();
  i.asks.forEach(({ item }, at) => {
    const setId = setIdByAsk[at] ?? null;
    if (setId === null || item.objektId !== undefined) return;
    askedByName.set(setId, [...(askedByName.get(setId) ?? []), item.collectionSlug]);
  });
  return { entries, sets, setIdByAsk, askedByName };
}
