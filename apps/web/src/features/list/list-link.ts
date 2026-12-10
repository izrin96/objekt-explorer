import type { PublicList } from "@repo/api/schemas/list";
import type { PublicProfile } from "@repo/api/schemas/profile";
import { linkOptions } from "@tanstack/react-router";

import { nicknameParam } from "@/lib/address";

type ListLinkTarget = Pick<PublicList, "slug" | "profileSlug"> & {
  profileAddress?: string | null;
  profile?: Pick<PublicProfile, "nickname" | "address"> | null;
};

export function getListLinkOption(list: ListLinkTarget) {
  const address = list.profileAddress ?? list.profile?.address ?? null;

  if (address && list.profileSlug) {
    return linkOptions({
      to: "/@{$nickname}/list/$slug",
      params: {
        nickname: nicknameParam(address, list.profile?.nickname),
        slug: list.profileSlug,
      },
    });
  }

  return linkOptions({ to: "/list/$slug", params: { slug: list.slug } });
}

export function tradePostLink(
  list: Pick<PublicList, "slug" | "profileAddress" | "tradeHandle"> & {
    linkedList?: Pick<PublicList, "profileAddress"> | null;
  },
) {
  const handle = list.profileAddress ?? list.linkedList?.profileAddress ?? list.tradeHandle ?? null;
  if (!handle) return null;
  return linkOptions({
    to: "/trade/@{$handle}/$slug",
    params: { handle: handle.toLowerCase(), slug: list.slug },
  });
}
