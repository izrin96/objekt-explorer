import type { ListType } from "@repo/api/schemas/list";

export function partnerSwitch(list: {
  listType: ListType;
  linkedList?: unknown;
}): "have" | "want" | null {
  if (list.listType === "general" || !list.linkedList) return null;
  return list.listType === "want" ? "have" : "want";
}
