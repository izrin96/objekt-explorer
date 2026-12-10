import type { QueryClient } from "@tanstack/react-query";

import { useChatDraft } from "@/stores/chat-draft";

export async function forgetSession(queryClient: QueryClient) {
  useChatDraft.setState({ cards: {}, drafts: {} });
  queryClient.removeQueries({ type: "inactive" });
  await queryClient.invalidateQueries();
}
