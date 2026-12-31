import type { Collection, Objekt } from "@repo/db/indexer/schema";

import type { ObjektVersion } from "../reprint";

export type CollectionField =
  | "id"
  | "createdAt"
  | "slug"
  | "collectionId"
  | "season"
  | "member"
  | "members"
  | "artist"
  | "collectionNo"
  | "class"
  | "thumbnailImage"
  | "frontImage"
  | "backImage"
  | "backgroundColor"
  | "textColor"
  | "onOffline"
  | "bandImageUrl"
  | "frontMedia"
  | "hasAudio";

export type ProcessedImageField =
  | "processedThumbnailImage"
  | "processedFrontImage"
  | "processedBackImage";

export type IndexedObjekt = Pick<Collection, CollectionField> & {
  originalFrontImage?: string;
  originalBackImage?: string;
};

export type OwnedObjekt = IndexedObjekt &
  Pick<Objekt, "mintedAt" | "receivedAt" | "serial" | "transferable"> & {
    tokenId: string;
    reprint?: true;
  };

export type ValidObjekt = OwnedObjekt | IndexedObjekt;

export type ListEntryFields = {
  entryId: number;
  price: number | null;
  isQyop: boolean;
  note: string | null;
  ratio: number | null;
  version?: ObjektVersion;
  set?: {
    id: number;
    size: number;
    price: number | null;
    asks: number | null;
    missing: number;
    gone?: true;
  };
};

export type FloorLine = {
  version: ObjektVersion;
  floorPrice: number | null;
  hasQyop: boolean;
};

export type MarketFields = {
  floorPrice: number | null;
  hasQyop: boolean;
  listingCount: number;
  listedAt: number;
  /** one per version for sale, or the chosen one alone, Original first; absent with no RS for sale */
  floorLines?: FloorLine[];
};

export type HeldFields = {
  copies: number;
  minSerial: number;
  minSerialTokenId: string;
  firstReceivedAt: string;
};

export type PinState = {
  isPin: boolean;
  isLocked: boolean;
  pinOrder: number | null;
};

export type ObjektTags = {
  tags: string[];
  edition: 1 | 2 | 3 | null;
};

/** A hidden-serial entry has no serial or token but still says whether its copy can be transferred and is a reprint. */
export type ListObjekt = ValidObjekt & ListEntryFields & { transferable?: boolean; reprint?: true };
export type MarketObjekt = IndexedObjekt & MarketFields;
export type HeldObjekt = IndexedObjekt & HeldFields;

export type GridObjekt = ValidObjekt &
  ObjektTags &
  Partial<ListEntryFields & MarketFields & HeldFields & PinState>;

export type OwnedGridObjekt = GridObjekt & OwnedObjekt;
