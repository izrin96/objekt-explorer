import { type PlanList, postGroupOf, type PostPlan } from "../schemas/trade-post";
import type { PostChange, PostRow } from "./trade-post-rows";

/** The post a row holds, on Trade or not, each list with its Trade state in that row. */
export function postOfRow(lists: readonly PlanList[], row: PostRow) {
  const { leadOnTrade, wantOnTrade } = row.state;
  return postGroupOf(
    lists.flatMap((list) => {
      if (list.id === row.leadListId) return [{ ...list, discoverable: leadOnTrade }];
      if (list.id === row.wantListId) return [{ ...list, discoverable: wantOnTrade }];
      return [];
    }),
  );
}

/**
 * What `savePost` has `writePosts` write for a plan. `row` is the edited post's row, null for a
 * new post. The own lists the edit drops are `removed`; the caller deletes them after the write.
 */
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
