import type { PublicProfile } from "@repo/api/schemas/profile";
import { createContext, use } from "react";

import { useUserProfiles } from "@/features/user/hooks";
import { isSameAddress } from "@/lib/address";
import { useColumns } from "@/stores/columns";

export const ProfileContext = createContext<PublicProfile | null>(null);

function useProfileTarget(): PublicProfile | null {
  return use(ProfileContext);
}

export function useProfile(): PublicProfile {
  const profile = use(ProfileContext);
  if (!profile) throw new Error("useProfile must be used within a ProfileProvider");
  return profile;
}

export function useProfileAuthed(): boolean {
  const target = useProfileTarget();
  const profiles = useUserProfiles();
  if (!target) return false;
  return profiles.some((p) => isSameAddress(p.address, target.address));
}

export function useProfileColumns(): number {
  return useColumns();
}
