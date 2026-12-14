import type { AlertPayload } from "@repo/api/schemas/notification";
import { linkOptions } from "@tanstack/react-router";

type AlertLinkSource = { payload: AlertPayload; postPage?: { handle: string; slug: string } };

export function alertLink({ payload, postPage }: AlertLinkSource) {
  if (postPage) {
    return linkOptions({
      to: "/trade/@{$handle}/$slug",
      params: { handle: postPage.handle, slug: postPage.slug },
    });
  }
  return linkOptions({
    to: "/trade/for-you",
    search: { match: payload.match ?? "any", list: payload.list.slug },
  });
}
