import { displayNickname } from "@/lib/address";

export function listOwnerName(list: {
  profileAddress: string | null;
  profile?: { nickname: string | null } | null;
  user?: { name: string | null } | null;
}): string | null {
  if (list.profileAddress) return displayNickname(list.profileAddress, list.profile?.nickname);
  return list.user?.name ?? null;
}
