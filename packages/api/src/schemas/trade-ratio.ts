import * as z from "zod";

import type { OpenToFlags } from "./open-to";

/** One objekt's or rule's own ratio: how many of the other's it goes for. 1 is "one for one" on a post or list that has a ratio. */
export const tradeRatioSchema = z.int().min(1).max(99);

/** A list's Ratio for all. */
export const listRatioSchema = z.int().min(2).max(99);

/** A post's ratio as its owner typed it, any `give` of theirs for `get` of the other's; 1 and 1 says it has none. */
export const postRatioSchema = z.object({ give: tradeRatioSchema, get: tradeRatioSchema });
export type PostRatio = z.infer<typeof postRatioSchema>;

/** What a post says about its ratio; null when it never did, and its lists' ratios are read instead. */
export type PostSays = PostRatio | "none" | null;

export type PostRatioRow = Pick<OpenToFlags, "matchHave"> & {
  ratioGive: number | null;
  ratioGet: number | null;
};

/** A `trade_post` row as far as its lists' ratios go. */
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
 * a build from before them leaves the old pair there when it changes the post's kind.
 */
export function postRatioOf(
  { ratioGive, ratioGet, matchHave }: PostRatioRow,
  leadType: string,
): PostSays {
  if (!isSwapPost(leadType, matchHave)) return null;
  if (ratioGive === null || ratioGet === null) return null;
  const ratio = { give: ratioGive, get: ratioGet };
  return isNoRatio(ratio) ? "none" : ratio;
}

/** The pair to show for what a post says, null for none. */
export const shownRatio = (says: PostSays): PostRatio | null => (says === "none" ? null : says);

/** The post a list is in, null for none. */
export type ListPost = { onTrade: boolean; says: PostSays } | null;

type RowOfList = PostRatioRow & { onTrade: boolean; leadType: string };

/** The post of the rows a list is in: the one it is on Trade in, else the first. */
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

/** {@link listPostOf} over a person's rows, lowest id first. */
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

/** A list's Ratio for all while it counts: it sleeps while the list is on Trade in a post that says its own. */
export const listRatioInForce = (ratio: number | null, post: ListPost): number | null =>
  saidNow(post) === null ? ratio : null;

/** What an entry with no ratio of its own goes by: its post's ratio, else its list's; null for neither. */
export type FollowedRatio = PostRatio | number | null;

export function followedRatio(ratio: number | null, post: ListPost): FollowedRatio {
  const says = saidNow(post);
  return says === null ? ratio : shownRatio(says);
}

/** An entry's or rule's own ratio; a stored 1 means something only beside a ratio it replaces. */
export const ownRatioOf = (own: number | null, follows: FollowedRatio) =>
  own === 1 && follows === null ? null : own;

/** The one number an entry goes at: its own, else its list's in force; null when it follows its post. */
export const entryRatioOf = (own: number | null, list: { ratio: number | null; post: ListPost }) =>
  ownRatioOf(own, followedRatio(list.ratio, list.post)) ?? listRatioInForce(list.ratio, list.post);
