import {
  type ComposerStart,
  type PlanList,
  POST_KINDS,
  postsOf,
  startForPost,
} from "@repo/api/schemas/trade-post";
import * as z from "zod";

import { flag } from "@/features/filters/search-schema";
import { isSafeRedirect } from "@/lib/utils";

export const NEW_POST: ComposerStart = {
  kind: null,
  have: null,
  want: null,
  sale: null,
  alsoPay: false,
  alsoSwap: false,
  replaces: null,
};

const slug = z.string().min(1).max(256).optional().catch(undefined);

export const composerSearchSchema = z.object({
  kind: z.enum(POST_KINDS).optional().catch(undefined),
  have: slug,
  want: slug,
  sale: slug,
  alsoPay: flag(),
  alsoSwap: flag(),
  edit: slug,
  again: z.coerce.number().pipe(z.int32().positive()).optional().catch(undefined),
  from: z.string().max(2048).refine(isSafeRedirect).optional().catch(undefined),
});

export type ComposerSearch = z.infer<typeof composerSearchSchema>;

export function composerSearch(start: ComposerStart, from?: string): ComposerSearch {
  return {
    ...(start.kind && { kind: start.kind }),
    ...(start.have && { have: start.have }),
    ...(start.want && { want: start.want }),
    ...(start.sale && { sale: start.sale }),
    ...(start.alsoPay && { alsoPay: true }),
    ...(start.alsoSwap && { alsoSwap: true }),
    ...(start.replaces && { edit: start.replaces }),
    ...(!start.replaces && start.again !== undefined && { again: start.again }),
    ...(from !== undefined && isSafeRedirect(from) && { from }),
  };
}

export function resolveStart(search: ComposerSearch, lists: PlanList[]): ComposerStart {
  const edit =
    search.edit !== undefined && postsOf(lists).some((post) => post.anchor.slug === search.edit)
      ? search.edit
      : null;
  const edited = edit === null ? null : startForPost(lists, edit);
  if (edited !== null && search.kind === undefined) return edited;
  const own = (slug: string | undefined, type: PlanList["listType"]) =>
    slug !== undefined && lists.some((list) => list.slug === slug && list.listType === type)
      ? slug
      : null;
  return {
    kind: search.kind ?? null,
    have: own(search.have, "have"),
    want: own(search.want, "want"),
    sale: own(search.sale, "sale"),
    alsoPay: search.alsoPay ?? false,
    alsoSwap: search.alsoSwap ?? false,
    replaces: edit,
    ...(search.edit === undefined && search.again !== undefined && { again: search.again }),
  };
}

/**
 * A list page's start as Post again on the post off Trade that holds the list. A post with a side
 * the start does not open on is left out: Post would drop that side unseen.
 */
export function startAgain(
  start: ComposerStart,
  items: readonly { number: number | null; sides: readonly { slug: string }[] }[],
): ComposerStart {
  const picks = [start.have, start.sale, start.want];
  const item = items.find(
    ({ number, sides }) =>
      number !== null && sides.length > 0 && sides.every((side) => picks.includes(side.slug)),
  );
  if (start.replaces !== null || !item || item.number === null) return start;
  return { ...start, again: item.number };
}

export function returnPath(from: string | undefined) {
  return from !== undefined && isSafeRedirect(from) ? from : "/trade";
}

export function picksChanged(
  start: ComposerStart,
  choice: Omit<ComposerStart, "replaces" | "again"> & { unpair: boolean },
  typed: { name: string | null; description: string | null; openToOffers: boolean | null },
) {
  return (
    typed.name !== null ||
    typed.description !== null ||
    typed.openToOffers !== null ||
    choice.unpair ||
    choice.kind !== start.kind ||
    choice.have !== start.have ||
    choice.want !== start.want ||
    choice.sale !== start.sale ||
    choice.alsoPay !== start.alsoPay ||
    choice.alsoSwap !== start.alsoSwap
  );
}

/**
 * Edit post's Save has nothing to store while the picks and typed fields still equal the stored
 * post. The baseline is the stored post, not the page's start, which a list's Edit post or a near
 * fix may have opened with a list already added.
 */
export function saveUnchanged(
  lists: PlanList[],
  start: ComposerStart,
  choice: Omit<ComposerStart, "replaces" | "again"> & { unpair: boolean },
  typed: { name: string | null; description: string | null; openToOffers: boolean | null },
) {
  return (
    start.replaces !== null && !picksChanged(startForPost(lists, start.replaces), choice, typed)
  );
}

export function returnAfter(
  from: string | undefined,
  replaces: string | null,
  anchor: string | null,
) {
  const path = returnPath(from);
  if (replaces === null || anchor === replaces) return path;
  const url = new URL(path, "http://x");
  const segments = url.pathname.split("/");
  const onPostPage =
    segments[1] === "trade" && segments[2]?.startsWith("@") && segments.length === 4;
  if (!onPostPage || decodeURIComponent(segments[3]!) !== replaces) return path;
  if (anchor === null) return "/trade";
  segments[3] = encodeURIComponent(anchor);
  return segments.join("/") + url.search;
}
