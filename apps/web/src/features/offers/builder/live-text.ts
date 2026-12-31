import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export type LiveOffer = {
  get: number;
  give: number;
  /** what Send needs, else when the offer expires */
  needs: string;
};

/** Whether what the page says can still change by itself: a disabled or failed read is done. */
export const stillReading = (d: {
  reads: readonly { isLoading: boolean }[];
  waiting: boolean;
  prices: boolean;
}) => d.waiting || d.prices || d.reads.some((read) => read.isLoading);

export function liveText(before: LiveOffer, now: LiveOffer): string | null {
  const counts = before.get !== now.get || before.give !== now.give;
  const needs = before.needs !== now.needs;
  const said = [
    counts && m.offer_live_counts({ get: formatCount(now.get), give: formatCount(now.give) }),
    needs && now.needs,
  ].filter((text) => text !== false);
  return said.length > 0 ? said.join(" ") : null;
}
