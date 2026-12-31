import * as z from "zod";

import type { OpenToFlags } from "./open-to";

export const RATIO_MAX = 99;

export const tradeRatioSchema = z.int().min(1).max(RATIO_MAX);

export const listRatioSchema = z.int().min(2).max(RATIO_MAX);

/** A post's ratio as its owner typed it, any `give` of theirs for `get` of the other's. */
export const postRatioSchema = z.object({ give: tradeRatioSchema, get: tradeRatioSchema });
export type PostRatio = z.infer<typeof postRatioSchema>;
export type SentRatio = PostRatio & { typed?: true };

/** What a post says about its ratio; null when it never did, and its lists' ratios are read instead. */
export type PostSays = PostRatio | "none" | null;

export type PostRatioRow = Pick<OpenToFlags, "matchHave"> & {
  ratioGive: number | null;
  ratioGet: number | null;
};

export type RatioPostRow = PostRatioRow & {
  leadListId: number;
  wantListId: number | null;
  leadOnTrade: boolean;
  wantOnTrade: boolean;
  leadType: string;
};

/** The list types that carry a ratio; the direction comes from the type. */
export const takesRatio = (listType: string) => listType === "have" || listType === "want";

export const isNoRatio = ({ give, get }: PostRatio) => give === 1 && get === 1;

const isSwapPost = (leadType: string, matchHave: boolean) =>
  leadType === "have" || (leadType === "want" && matchHave);

/**
 * The only reader of a post's ratio columns. A Sell or Buy post never says one, whatever they hold:
 * a build from before them leaves the old pair there when it changes the post's kind. 1, 1 says it
 * has none, and 1 for 1 is 1, null (`savedRatio`).
 */
export function postRatioOf(
  { ratioGive, ratioGet, matchHave }: PostRatioRow,
  leadType: string,
): PostSays {
  if (!isSwapPost(leadType, matchHave)) return null;
  if (ratioGive === null) return null;
  if (ratioGet === null) return { give: 1, get: 1 };
  const ratio = { give: ratioGive, get: ratioGet };
  return isNoRatio(ratio) ? "none" : ratio;
}

export const shownRatio = (says: PostSays): PostRatio | null => (says === "none" ? null : says);

export type ListPost = { onTrade: boolean; says: PostSays } | null;

type RowOfList = PostRatioRow & { onTrade: boolean; leadType: string };

export function listPostOf(rows: readonly RowOfList[]) {
  const row = rows.find(({ onTrade }) => onTrade) ?? rows[0];
  if (!row) return null;
  const { onTrade, leadType } = row;
  return {
    onTrade,
    swap: isSwapPost(leadType, row.matchHave),
    says: postRatioOf(row, leadType),
  } satisfies ListPost & { swap: boolean };
}

/** `rows` must come lowest id first. */
export const postOfListIn = (rows: readonly RatioPostRow[], listId: number): ListPost =>
  listPostOf(
    rows.flatMap((row) =>
      row.leadListId === listId
        ? [{ ...row, onTrade: row.leadOnTrade }]
        : row.wantListId === listId
          ? [{ ...row, onTrade: row.wantOnTrade }]
          : [],
    ),
  );

const saidNow = (post: ListPost): PostSays => (post?.onTrade ? post.says : null);

export const listRatioInForce = (ratio: number | null, post: ListPost): number | null =>
  saidNow(post) === null ? ratio : null;

/** A pair is the post's ratio, a number the list's. */
export type FollowedRatio = PostRatio | number | null;

export function followedRatio(ratio: number | null, post: ListPost): FollowedRatio {
  const says = saidNow(post);
  return says === null ? ratio : shownRatio(says);
}

/** A stored 1 means something only beside a ratio it replaces. */
export const ownRatioOf = (own: number | null, follows: FollowedRatio) =>
  own === 1 && follows === null ? null : own;

/** Never the post's ratio: null for an entry that follows it. */
export const entryRatioOf = (own: number | null, list: { ratio: number | null; post: ListPost }) =>
  ownRatioOf(own, followedRatio(list.ratio, list.post)) ?? listRatioInForce(list.ratio, list.post);
