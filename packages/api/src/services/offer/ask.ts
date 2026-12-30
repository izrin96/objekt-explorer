import {
  type AskColumns,
  askColumns,
  askSetsOf,
  NO_ASK,
  offerRowOf,
  postAsksOf,
  rowRatio,
  sentPicks,
  wantsOrUnknown,
} from "../../lib/offer-ask";
import type { Copy } from "../../lib/offer-entry-ratio";
import type { PartnerRow } from "../../lib/offer-recipient-rules";
import { splitSets } from "../../lib/offer-sets";
import type { CreateOfferInput } from "../../schemas/offer";
import { type Asked, askCarriesRatio, askedGives, askOfPicks } from "../../schemas/offer-ask";
import type { RatioPostRow } from "../../schemas/trade-ratio";
import type { AllowedEntry } from "./core";
import { wantRatiosOn } from "./picker/shared";
import type { SetsAtSend } from "./set-asks";
import { givenVersions } from "./wanted-versions";

type SentAsk = CreateOfferInput["get"][number] & { kept: boolean };

export async function askAtSend(
  { give, get }: { give: CreateOfferInput["give"]; get: readonly SentAsk[] },
  on: {
    stored: number | null;
    namedRow: number | null;
    rows: readonly (PartnerRow & RatioPostRow)[];
    /** what the partner's own offers asked for, in a fix */
    asked: Asked | null;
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
  const row = offerRowOf(on.rows, on.stored, on.namedRow);
  const want = row?.wantListId ?? null;
  const ratio = rowRatio(row);
  // a give's own ratio on the Want leaves no sum, under a post's ratio or beside a pick's
  const givesMatter = give.length > 0 && (ratio !== null || askCarriesRatio(picks, sets));
  const wants =
    want !== null && givesMatter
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
  const asked = on.asked && askedGives(give, on.asked);
  return askColumns(
    askOfPicks({
      get: picks,
      give: give.map((item) => ({
        ...item,
        count: 1,
        version: versions?.get(item.objektId),
        asked: asked?.has(item),
      })),
      asks: { ...postAsksOf(loose, on.spare, members, ratio), sets },
      wants,
    }),
  );
}
