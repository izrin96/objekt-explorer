import type {
  CandidateItem,
  CollectionAsk,
  PartnerList,
  PartnerSet,
} from "@repo/api/schemas/offer";
import { createContext } from "react";

import type { CopyGroup } from "./copy-groups";
import type { Collections, OfferPick } from "./pick";

export type PickerSelection = {
  selection: ReadonlyMap<string, OfferPick>;
  /** the partner's sets as last read; a picked one that is not here is gone */
  live?: ReadonlyMap<number, PartnerSet>;
  /** the room there is for one of these */
  roomFor: (items: readonly CandidateItem[]) => number;
  lists: readonly PartnerList[];
  sale?: { askOf: (item: CandidateItem) => CollectionAsk | null; currency: string };
  fullId: string;
  onToggle: (item: CandidateItem, collections: Collections) => void;
  onCount: (item: CandidateItem, count: number, collections: Collections) => void;
  onOpen: (
    group: CopyGroup,
    collections: Collections,
    opener: HTMLElement,
    groupKey: string,
  ) => void;
  onToggleSet: (set: PartnerSet, collections: Collections) => void;
};

export const PickerSelectionContext = createContext<PickerSelection | null>(null);
