import { type PlanList, postGroupOf, type PostKind, type PostPlan } from "../schemas/trade-post";
import { isNoRatio, type PostRatio } from "../schemas/trade-ratio";
import type { PostChange, PostRow } from "./trade-post-rows";

export function postOfRow(lists: readonly PlanList[], row: PostRow) {
  const { leadOnTrade, wantOnTrade } = row.state;
  return postGroupOf(
    lists.filter((list) => list.id === row.leadListId || list.id === row.wantListId),
    (list) => (list.id === row.leadListId ? leadOnTrade : wantOnTrade),
  );
}

export function saveChange(
  plan: Extract<PostPlan, { ok: true }>,
  row: PostRow | null,
  postOnly: ReadonlySet<number>,
  openToOffers?: boolean,
) {
  return {
    removed: plan.off.filter((id) => postOnly.has(id)),
    freed: plan.off.filter(
      (id) => !postOnly.has(id) && (row?.leadListId === id || row?.wantListId === id),
    ),
    pair: plan.link,
    unpair: plan.unlink,
    post: row === null ? null : { row: row.id, lead: plan.lead },
    sides: [
      ...plan.on.map(({ id, flags }) => ({
        listId: id,
        on: true,
        ...flags,
        ...(plan.saleSwaps?.id === id ? { takesSwaps: plan.saleSwaps.takesSwaps } : {}),
        ...(id === plan.lead && openToOffers !== undefined ? { openToOffers } : {}),
      })),
      ...plan.off.map((id) => ({ listId: id, on: false })),
    ],
  } satisfies PostChange;
}

/** Undefined keeps the stored ratio; `postRatioOf` reads what this stores. */
export function savedRatio(kind: PostKind, sent: (PostRatio & { typed?: true }) | undefined) {
  if (kind !== "swap") return { ratioGive: null, ratioGet: null };
  return (
    sent && { ratioGive: sent.give, ratioGet: sent.typed && isNoRatio(sent) ? null : sent.get }
  );
}
