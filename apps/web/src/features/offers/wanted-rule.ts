import type { QueryClient } from "@tanstack/react-query";

import { toastManager } from "@/components/ui/toast";
import { addActionToast } from "@/lib/action-toast";
import { client } from "@/lib/orpc";
import { m } from "@/paraglide/messages";
import { useNoticesStore } from "@/stores/notices";

const WANTED_RULE_NUDGE = "offer-rule-only-wanted-nudge";

type NudgedPost = { id: number; name: string };

async function closePost(queryClient: QueryClient, post: NudgedPost) {
  try {
    await client.trade.setOpenToOffers({ postId: post.id, openToOffers: false });
    await queryClient.invalidateQueries();
    toastManager.add({ type: "success", title: m.offer_rule_wanted_on({ post: post.name }) });
  } catch {
    toastManager.add({ type: "error", title: m.offer_rule_wanted_on_error() });
  }
}

export function nudgeWantedRule(
  queryClient: QueryClient,
  post: { id?: number | null; name: string } | null,
) {
  if (post?.id == null) return;
  const nudged = { id: post.id, name: post.name };
  const notices = useNoticesStore.getState();
  if (notices.dismissed.includes(WANTED_RULE_NUDGE)) return;
  notices.dismiss(WANTED_RULE_NUDGE);
  addActionToast(
    {
      title: m.offer_nudge_wanted_title({ post: nudged.name }),
      description: m.offer_nudge_wanted_desc({ post: nudged.name }),
      timeout: 12_000,
    },
    { label: m.offer_rule_turn_on(), onClick: () => void closePost(queryClient, nudged) },
  );
}
