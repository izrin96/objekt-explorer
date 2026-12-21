import type { TradeView } from "@repo/api/schemas/offer";

import { isSameAddress } from "@/lib/address";

export type ReceiveOption = TradeView["receiveAt"]["options"][number];

const startOf = (options: readonly ReceiveOption[]) =>
  (options.find((option) => option.isDefault) ?? options[0])?.address;

export function receiveAtValue(options: readonly ReceiveOption[], chosen: string | null) {
  const start = startOf(options);
  if (options.length < 2 || start === undefined) return null;
  const picked = options.find((option) => isSameAddress(option.address, chosen));
  return { value: picked?.address ?? start, start };
}

export function linkedReceiveOptions(
  profiles: readonly { address: string; nickname: string | null }[],
  defaultAddress: string | null | undefined,
): ReceiveOption[] {
  return profiles
    .map((profile) => ({ ...profile, isDefault: isSameAddress(profile.address, defaultAddress) }))
    .toSorted((a, b) => Number(b.isDefault) - Number(a.isDefault));
}

export function offerReceiveAt(options: readonly ReceiveOption[], picked: string | null) {
  const option = options.find((candidate) => isSameAddress(candidate.address, picked));
  return option && !option.isDefault ? option.address : undefined;
}
