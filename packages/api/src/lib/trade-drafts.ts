import type { PostKind } from "../schemas/trade-post";

type Role = "have" | "sale" | "want";

export type DraftRow = {
  id: number;
  slug: string;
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
  /** how many of the list's sets are missing an objekt and have one left (`needsFix`) */
  missingSets: number;
  postId: number | null;
  number: number | null;
  name: string | null;
  openToOffers: boolean | null;
  onTrade: boolean;
};

export type NotPosted = {
  key: string;
  number: number | null;
  name: string | null;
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
    follows: boolean;
    listName: string | null;
  }[];
  missingSets: number;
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
    missingSets: rows.reduce((sum, row) => sum + row.missingSets, 0),
    updatedAt: newest.updatedAt,
  };
}

type Member = Pick<DraftRow, "id" | "slug"> & { listType: string };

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

export function draftItemIds(group: Member[], slug: string): number[] {
  const items = splitDraft(group);
  const index = items.findIndex((picked) => picked.some((row) => row.slug === slug));
  if (index === -1) return [];
  const others = new Set(
    items.flatMap((picked, i) => (i === index ? [] : picked.map((r) => r.id))),
  );
  return items[index]!.map((row) => row.id).filter((id) => !others.has(id));
}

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
