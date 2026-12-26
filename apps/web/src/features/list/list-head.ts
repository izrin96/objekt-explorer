import type { PublicList } from "@repo/api/schemas/list";
import type { QueryClient } from "@tanstack/react-query";

import type { CompareSearch } from "@/features/compare/search-schema";
import { ogImage, type OgTarget } from "@/features/og/target";
import { nicknameParam } from "@/lib/address";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

import { listOwnerName } from "./list-owner";
import { LIST_TYPE_LABEL } from "./list-type-labels";
import { listEntriesPreload } from "./queries";

const DESCRIPTION_LENGTH = 200;

type HeadList = Pick<
  PublicList,
  | "slug"
  | "name"
  | "listType"
  | "description"
  | "user"
  | "profile"
  | "profileAddress"
  | "profileSlug"
>;

function shareDescription(list: HeadList) {
  const written = list.description?.replace(/\s+/g, " ").trim();
  if (written) {
    const letters = Array.from(written);
    return letters.length > DESCRIPTION_LENGTH
      ? `${letters.slice(0, DESCRIPTION_LENGTH - 1).join("")}…`
      : written;
  }
  const type = LIST_TYPE_LABEL[list.listType]();
  const owner = listOwnerName(list);
  return owner ? m.list_share_description({ type, owner }) : type;
}

function addressOf(list: HeadList): { url: string; card: OgTarget } {
  if (list.profile && list.profileSlug) {
    const nickname = nicknameParam(list.profile.address, list.profile.nickname);
    const slug = list.profileSlug;
    return {
      url: `/@${encodeURIComponent(nickname)}/list/${encodeURIComponent(slug)}`,
      card: { kind: "profile-list", nickname, slug },
    };
  }
  return {
    url: `/list/${encodeURIComponent(list.slug)}`,
    card: { kind: "list", slug: list.slug },
  };
}

export function listDetailHead({
  loaderData,
  match,
}: {
  loaderData?: { list: HeadList & { heldByOwner: boolean } };
  match: { context: { queryClient: QueryClient }; search: CompareSearch };
}) {
  if (!loaderData) return {};
  const { list } = loaderData;
  const { url, card } = addressOf(list);
  const { meta, links } = generateMetadata({
    title: m.page_titles_list_detail({ name: list.name }),
    // the address's next holder is not whose list this is, and the list has no card then
    social: list.heldByOwner
      ? { description: shareDescription(list), image: ogImage(card), url }
      : undefined,
  });
  return {
    meta,
    links: [...links, ...listEntriesPreload(match.context.queryClient, list.slug, match.search)],
  };
}
