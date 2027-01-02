import { type Deal, needsYou } from "../schemas/chat-deal";
import { TRADE_EXPIRE_DAYS } from "../schemas/offer";
import { DAY_MS } from "./time";

/** An open offer, by when it was sent, or a running trade, by when it was accepted. */
type OpenRow = { kind: "offer" | "trade"; at: string; deal?: Deal | null };

const endsAt = ({ kind, at, deal }: OpenRow) =>
  kind === "offer" && deal?.until
    ? Date.parse(deal.until)
    : Date.parse(at) + TRADE_EXPIRE_DAYS * DAY_MS;

/** My trades' groups above History. Rows come newest first; Needs you is by what ends soonest. */
export function mineGroups<Row extends OpenRow>(rows: readonly Row[]) {
  const waits = ({ deal }: Row) => (deal ? needsYou(deal.state) : false);
  const rest = rows.filter((row) => !waits(row));
  return {
    needsYou: rows.filter(waits).toSorted((a, b) => endsAt(a) - endsAt(b)),
    // an offer with no deal ended between the two reads
    waiting: rest.filter((row) => row.kind === "offer" && row.deal),
    inProgress: rest.filter((row) => row.kind === "trade"),
  };
}
