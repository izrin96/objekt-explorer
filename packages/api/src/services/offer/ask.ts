import {
  type AskColumns,
  askColumns,
  NO_ASK,
  postAsksOf,
  postWantOf,
  sentPicks,
  wantsOrUnknown,
} from "../../lib/offer-ask";
import type { Copy } from "../../lib/offer-entry-ratio";
import type { PartnerRow } from "../../lib/offer-recipient-rules";
import type { CreateOfferInput } from "../../schemas/offer";
import { askOfPicks } from "../../schemas/offer-ask";
import type { AllowedEntry } from "./core";
import { wantRatiosOn } from "./picker/shared";

export async function askAtSend(
  { give, get }: Pick<CreateOfferInput, "give" | "get">,
  on: {
    stored: number | null;
    namedRow: number | null;
    rows: readonly PartnerRow[];
    entries: readonly AllowedEntry[];
    spare: readonly Copy[];
  },
): Promise<AskColumns> {
  const entries = on.entries.filter((entry) => entry.listId === on.stored);
  const [first] = entries;
  if (on.stored === null || !first) return NO_ASK;
  const picks = sentPicks(get, first.listSlug, entries, on.spare);
  const want = postWantOf(on.rows, on.stored, on.namedRow);
  const mayHaveRatiosOnBothSides =
    want !== null && give.length > 0 && picks.some((pick) => pick.ratio !== undefined);
  const wants = mayHaveRatiosOnBothSides
    ? await wantsOrUnknown(
        wantRatiosOn(
          want,
          give.map((item) => item.collectionSlug),
        ),
      )
    : null;
  return askColumns(
    askOfPicks({
      get: picks,
      give: give.map((item) => ({ ...item, count: 1 })),
      asks: postAsksOf(entries, on.spare),
      wants,
    }),
  );
}
