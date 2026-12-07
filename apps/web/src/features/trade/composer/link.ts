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

/** `/trade/new`'s search: the composer's start, with `edit` for `replaces`, and where Post returns. */
export const composerSearchSchema = z.object({
  kind: z.enum(POST_KINDS).optional().catch(undefined),
  have: slug,
  want: slug,
  sale: slug,
  alsoPay: flag(),
  alsoSwap: flag(),
  /** the anchor slug of the post being edited */
  edit: slug,
  from: z.string().max(2048).refine(isSafeRedirect).optional().catch(undefined),
});

export type ComposerSearch = z.infer<typeof composerSearchSchema>;

/** The search a caller links with; empty and false values stay out of the URL. */
export function composerSearch(start: ComposerStart, from?: string): ComposerSearch {
  return {
    ...(start.kind && { kind: start.kind }),
    ...(start.have && { have: start.have }),
    ...(start.want && { want: start.want }),
    ...(start.sale && { sale: start.sale }),
    ...(start.alsoPay && { alsoPay: true }),
    ...(start.alsoSwap && { alsoSwap: true }),
    ...(start.replaces && { edit: start.replaces }),
    ...(from !== undefined && isSafeRedirect(from) && { from }),
  };
}

/**
 * The start the page opens on. A slug counts only for a post-only list of the viewer's of that
 * type, or a list of the post `edit` names (one of their posts); an `edit` link without picks
 * opens on that post as it stands. A shelf list named by an older Post it link is dropped.
 */
export function resolveStart(search: ComposerSearch, lists: PlanList[]): ComposerStart {
  const edit =
    search.edit !== undefined && postsOf(lists).some((post) => post.anchor.slug === search.edit)
      ? search.edit
      : null;
  const edited = edit === null ? null : startForPost(lists, edit);
  if (edited !== null && search.kind === undefined) return edited;
  const inEdited = [edited?.have, edited?.want, edited?.sale];
  const own = (slug: string | undefined, type: PlanList["listType"]) =>
    slug !== undefined &&
    lists.some(
      (list) =>
        list.slug === slug &&
        list.listType === type &&
        (list.postOnly === true || inEdited.includes(slug)),
    )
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
  };
}

/** Where Post returns: `from` when it is a same-origin path, else Browse. */
export function returnPath(from: string | undefined) {
  return from !== undefined && isSafeRedirect(from) ? from : "/trade";
}

/**
 * Whether the picks differ from where the page opened, or a name or description was typed, or the
 * Want item "Open to other offers" was removed or added back, so leaving would lose them. A field is
 * changed once it is not null.
 */
export function picksChanged(
  start: ComposerStart,
  choice: Omit<ComposerStart, "replaces"> & { unpair: boolean },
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
 * Where leaving after a save or a take off goes: `returnPath(from)`, unless `from` is the edited
 * post's own page and the post is now anchored elsewhere (`anchor`), or off Trade (null), where
 * that page would say the post is gone. Then it is the new anchor's page, or Browse.
 */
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
