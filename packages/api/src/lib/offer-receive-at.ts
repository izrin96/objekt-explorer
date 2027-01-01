import type { TradeStatus } from "../schemas/offer";
import type { AddressRef } from "../schemas/trade-person";
import type { PartnerIdentity } from "./trade-rank";

/** Addresses are lowercase, as accept snapshots and stores them. */
export type ReceiveTrade = {
  status: TradeStatus;
  userA: string;
  userB: string;
  receiveA: string | null;
  receiveB: string | null;
  legs: readonly { toUserId: string; toAddresses: readonly string[] }[];
};

type ReceiveLegs = Pick<ReceiveTrade, "status" | "legs">;

export function receiveOptions(trade: ReceiveLegs, party: string): string[] {
  if (trade.status !== "in_progress") return [];
  const snapshot = new Set(
    trade.legs.flatMap((leg) => (leg.toUserId === party ? leg.toAddresses : [])),
  );
  return snapshot.size < 2 ? [] : [...snapshot].toSorted();
}

export const canReceiveAt = (trade: ReceiveLegs, party: string, address: string) =>
  receiveOptions(trade, party).includes(address);

export function chosenBy(trade: ReceiveTrade, party: string) {
  const stored = party === trade.userA ? trade.receiveA : trade.receiveB;
  return stored !== null && canReceiveAt(trade, party, stored) ? stored : null;
}

export const carriedChoice = (offered: string | null, linked: ReadonlySet<string>) =>
  offered !== null && linked.has(offered) ? offered : null;

type Profiles = Pick<PartnerIdentity, "address" | "nickname" | "also">;

const profilesOf = (identity: Profiles): AddressRef[] =>
  identity.address === null
    ? []
    : [{ address: identity.address, nickname: identity.nickname }, ...identity.also];

const nicknameIn = (identity: Profiles, address: string) =>
  profilesOf(identity).find((profile) => profile.address === address)?.nickname ?? null;

export function receiveAtView(trade: ReceiveTrade, me: string, mine: Profiles, theirs: Profiles) {
  const linked = profilesOf(mine).map((profile) => profile.address);
  const rank = (address: string) => {
    const index = linked.indexOf(address);
    return index === -1 ? linked.length : index;
  };
  const partnerChosen = chosenBy(trade, me === trade.userA ? trade.userB : trade.userA);
  return {
    receiveAt: {
      chosen: chosenBy(trade, me),
      options: receiveOptions(trade, me)
        .toSorted((a, b) => rank(a) - rank(b))
        .map((address) => ({
          address,
          nickname: nicknameIn(mine, address),
          isDefault: address === mine.address,
        })),
    },
    partnerReceiveAt:
      partnerChosen === null
        ? null
        : { address: partnerChosen, nickname: nicknameIn(theirs, partnerChosen) },
  };
}
