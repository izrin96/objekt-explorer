import type { ChatBox } from "@repo/api/schemas/chat";

export type OpenThread = { id: number; empty: boolean; archived: boolean };

export function nextDraftId(remembered: number | null, open: OpenThread | null, listed: number[]) {
  if (open?.empty) return open.id;
  if (remembered !== null && listed.includes(remembered)) return null;
  return remembered;
}

export function showsDraft(
  draftId: number | null,
  open: OpenThread | null,
  listed: number[],
  box: ChatBox,
  q: string | undefined,
) {
  return (
    box === "inbox" &&
    q === undefined &&
    open !== null &&
    open.id === draftId &&
    !open.archived &&
    !listed.includes(open.id)
  );
}
