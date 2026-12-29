import {
  type AskColumns,
  askColumns,
  askSetsOf,
  NO_ASK,
  postAsksOf,
  postWantOf,
  sentPicks,
  wantsOrUnknown,
} from "../../lib/offer-ask";
import type { Copy } from "../../lib/offer-entry-ratio";
import type { PartnerRow } from "../../lib/offer-recipient-rules";
import { splitSets } from "../../lib/offer-sets";
import type { CreateOfferInput } from "../../schemas/offer";
import { askCarriesRatio, askOfPicks } from "../../schemas/offer-ask";
import type { AllowedEntry } from "./core";
import { wantRatiosOn } from "./picker/shared";
import type { SetsAtSend } from "./set-asks";
import { givenVersions } from "./wanted-versions";

export async function askAtSend(
  { give, get }: Pick<CreateOfferInput, "give" | "get">,
  on: {
    stored: number | null;
    namedRow: number | null;
    rows: readonly PartnerRow[];
    entries: readonly AllowedEntry[];
    sets: SetsAtSend | null;
    spare: readonly Copy[];
  },
): Promise<AskColumns> {
  const entries = on.entries.filter((entry) => entry.listId === on.stored);
  const [first] = entries;
  if (on.stored === null || !first) return NO_ASK;
  const { loose, members } = splitSets(entries);
  const picks = sentPicks(get, first.listSlug, loose, on.spare, on.sets?.setIdByAsk);
  const sets = askSetsOf(on.sets?.sets ?? [], members);
  const want = postWantOf(on.rows, on.stored, on.namedRow);
  const mayHaveRatiosOnBothSides = want !== null && give.length > 0 && askCarriesRatio(picks, sets);
  const wants = mayHaveRatiosOnBothSides
    ? await wantsOrUnknown(
        wantRatiosOn(
          want,
          give.map((item) => item.collectionSlug),
        ),
      )
    : null;
  const versions =
    wants === null || wants === "unknown"
      ? undefined
      : await givenVersions(give, new Set(Object.keys(wants)));
  return askColumns(
    askOfPicks({
      get: picks,
      give: give.map((item) => ({ ...item, count: 1, version: versions?.get(item.objektId) })),
      asks: { ...postAsksOf(loose, on.spare, members), sets },
      wants,
    }),
  );
}
