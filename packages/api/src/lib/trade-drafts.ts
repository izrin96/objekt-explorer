import type { PostKind } from "../schemas/trade-post";

type Role = "have" | "sale" | "want";

/** One list of the viewer's, post-only in no row or in a row off Trade, with that row, if any. */
export type DraftRow = {
  id: number;
  slug: string;
  /** the list's own name: a shelf list's, or a post-only list's label */
  listName: string;
  postOnly: boolean;
  listType: Role;
  matchHave: boolean;
  matchSale: boolean;
  takesSwaps: boolean;
  createdAt: string;
  updatedAt: string;
  count: number;
  rules: number;
  postId: number | null;
  number: number | null;
  /** the row's name; null in no row */
  name: string | null;
  /** the row's Want item "Open to other offers"; null in no row */
  openToOffers: boolean | null;
  onTrade: boolean;
};

export type NotPosted = {
  key: string;
  /** the post's number, null for a draft that was never posted */
  number: number | null;
  /** the post's name, null for a draft or an unnamed post */
  name: string | null;
  /** the post's Want item "Open to other offers"; null for a draft, which stores none */
  openToOffers: boolean | null;
  start: {
    kind: PostKind;
    have: string | null;
    want: string | null;
    sale: string | null;
    alsoPay: boolean;
    alsoSwap: boolean;
  };
  sides: {
    role: Role;
    slug: string;
    count: number;
    rules: number;
    /** a shelf list the side follows */
    follows: boolean;
    /** the followed list's name, null for a side of the post's own */
    listName: string | null;
  }[];
  updatedAt: string;
};

const ROLES: Role[] = ["have", "sale", "want"];

function itemOf(
  rows: DraftRow[],
  post: { number: number; name: string | null; openToOffers: boolean | null } | null,
): NotPosted {
  const ordered = rows.toSorted(
    (a, b) => ROLES.indexOf(a.listType) - ROLES.indexOf(b.listType) || a.id - b.id,
  );
  const have = ordered.find((row) => row.listType === "have") ?? null;
  const sale = ordered.find((row) => row.listType === "sale") ?? null;
  const want = ordered.find((row) => row.listType === "want") ?? null;

  const kind: PostKind = sale ? "sell" : have ? "swap" : want?.matchHave ? "swap" : "buy";
  const newest = rows.reduce((a, b) => (Date.parse(b.updatedAt) > Date.parse(a.updatedAt) ? b : a));
  return {
    key: ordered[0]!.slug,
    number: post?.number ?? null,
    name: post?.name ?? null,
    openToOffers: post?.openToOffers ?? null,
    start: {
      kind,
      have: have?.slug ?? null,
      want: want?.slug ?? null,
      sale: sale?.slug ?? null,
      alsoPay: kind !== "buy" && Boolean(want?.matchSale),
      alsoSwap: kind === "sell" && (want !== null || Boolean(sale?.takesSwaps)),
    },
    sides: ordered.map(({ listType, slug, count, rules, postOnly, listName }) => ({
      role: listType,
      slug,
      count,
      rules,
      follows: !postOnly,
      listName: postOnly ? null : listName,
    })),
    updatedAt: newest.updatedAt,
  };
}

type Member = Pick<DraftRow, "id" | "slug"> & { listType: string };

/**
 * One draft group's items: it splits when it holds two lists of one role, the nth list of each
 * role going together and a role with fewer lists lending its first (design.md 6b).
 */
function splitDraft<T extends Member>(group: T[]): T[][] {
  const byRole = Object.groupBy(
    group.toSorted((a, b) => a.id - b.id),
    (row) => row.listType,
  );
  const count = Math.max(...ROLES.map((role) => byRole[role]?.length ?? 0));
  const items: T[][] = [];
  for (let i = 0; i < count; i++) {
    items.push(
      ROLES.flatMap((role) => {
        const lists = byRole[role];
        return lists ? [lists[i] ?? lists[0]!] : [];
      }),
    );
  }
  return items;
}

/**
 * The lists Delete removes for the item of a draft group named by `slug` (its key, or any list of
 * it): the item's lists that no other item of the group also shows.
 */
export function draftItemIds(group: Member[], slug: string): number[] {
  const items = splitDraft(group);
  const index = items.findIndex((picked) => picked.some((row) => row.slug === slug));
  if (index === -1) return [];
  const others = new Set(
    items.flatMap((picked, i) => (i === index ? [] : picked.map((r) => r.id))),
  );
  return items[index]!.map((row) => row.id).filter((id) => !others.has(id));
}

/**
 * Drafts (post-only lists in no row, grouped by `created_at`) and every post taken off Trade,
 * whatever its sides hold, for Your posts. A side added to a posted post and abandoned is a group of its own. A group holding
 * two lists of one role splits, so a draft has at most one list per role (design.md 6b).
 */
export function notPostedOf(rows: DraftRow[]): NotPosted[] {
  const items: NotPosted[] = [];

  const drafts = Map.groupBy(
    rows.filter((row) => row.postId === null && row.postOnly),
    (row) => row.createdAt,
  );
  for (const group of drafts.values()) {
    for (const picked of splitDraft(group)) items.push(itemOf(picked, null));
  }

  const posts = Map.groupBy(
    rows.filter((row) => row.postId !== null),
    (row) => row.postId,
  );
  for (const group of posts.values()) {
    if (group.some((row) => row.onTrade)) continue;
    const { number, name, openToOffers } = group[0]!;
    items.push(itemOf(group, number === null ? null : { number, name, openToOffers }));
  }

  return items.toSorted((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}
