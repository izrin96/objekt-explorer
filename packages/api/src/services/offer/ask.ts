import {
  type AskColumns,
  askColumns,
  NO_ASK,
  postAsksOf,
  postWantOf,
  sentPicks,
  wantsOrUnknown,
} from "../../lib/offer-ask";
import type { PartnerRow } from "../../lib/offer-recipient-rules";
import type { CreateOfferInput } from "../../schemas/offer";
import { askOfPicks } from "../../schemas/offer-ask";
import type { AllowedEntry } from "./core";
import { wantRatiosOn } from "./picker/shared";

/** What the post asks for the picks as the offer is sent, for the offer to keep; never read from the request. */
export async function askAtSend(
  { give, get }: Pick<CreateOfferInput, "give" | "get">,
  on: {
    stored: number | null;
    namedRow: number | null;
    rows: readonly PartnerRow[];
    entries: readonly AllowedEntry[];
    spare: readonly { id: string; slug: string }[];
  },
): Promise<AskColumns> {
  const entries = on.entries.filter((entry) => entry.listId === on.stored);
  if (on.stored === null || entries.length === 0) return NO_ASK;
  const picks = sentPicks(get, entries, on.spare);
  const want = postWantOf(on.rows, on.stored, on.namedRow);
  // Read only to tell "ratios on both sides", where the sender saw no number.
  const reads = want !== null && give.length > 0 && picks.some((pick) => pick.ratio !== undefined);
  const wants = reads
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
