import type { CandidateItem } from "@repo/api/schemas/offer";
import { reprintField } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

export type OfferSide = "give" | "get";

export type Collections = Readonly<Record<string, ValidObjekt | undefined>>;

export type OfferPick = {
  key: string;
  collectionSlug: string;
  objektId: string | null;
  count?: number;
  serial: number | null;
  serialEstimated?: boolean;
  reprint?: true;
  undecided?: true;
  askedReprint?: true;
  listSlug: string | null;
  flags: Pick<CandidateItem, "transferable" | "reserved" | "inOpenOffer" | "copies"> | null;
  kept?: boolean;
  replaces?: string;
  skip?: readonly string[];
  ratio?: number;
  ratioVaries?: true;
  setId?: number;
  onlyInSet?: true;
  setGone?: true;
};

export const anyKey = (collectionSlug: string) => `any:${collectionSlug}`;

export const reprintAskKey = (collectionSlug: string) => `reprint:${collectionSlug}`;

export const pickKey = (item: Pick<CandidateItem, "collectionSlug" | "objektId">) =>
  item.objektId ?? anyKey(item.collectionSlug);

export function toPick(item: CandidateItem): OfferPick {
  return {
    key: pickKey(item),
    collectionSlug: item.collectionSlug,
    objektId: item.objektId,
    serial: item.serial,
    serialEstimated: item.serialEstimated,
    ...reprintField(item.reprint),
    ...(item.undecided && { undecided: true }),
    listSlug: item.listSlug,
    flags: {
      transferable: item.transferable,
      reserved: item.reserved,
      inOpenOffer: item.inOpenOffer,
      copies: item.copies,
    },
    ...(item.ratio !== undefined && { ratio: item.ratio }),
  };
}

export function blockedReason(flags: OfferPick["flags"]) {
  if (!flags) return null;
  if (!flags.transferable) return m.offer_flag_not_transferable();
  if (flags.reserved) return m.offer_flag_reserved();
  return null;
}
