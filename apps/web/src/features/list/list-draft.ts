import { normalizeUserText } from "@repo/api/schemas/common/user-text";
import type { ListType } from "@repo/api/schemas/list";
import {
  type OpenTo,
  type OpenToFlags,
  openToOf,
  type SaleOpenTo,
} from "@repo/api/schemas/open-to";
import { takesRatio } from "@repo/api/schemas/trade-ratio";
import * as z from "zod";

import { displayNickname, isSameAddress } from "@/lib/address";
import type { client } from "@/lib/orpc";
import { m } from "@/paraglide/messages";

const CURRENCY_RE = /^[A-Za-z]{3}$/;

export type ListDraft = OpenToFlags & {
  name: string;
  description: string;
  listType: ListType;
  currency: string;
  linkedListId: number | null;
  profileAddress: string | null;
  isProfileBind: boolean;
  gridColumns: number | null;
  hideSerial: boolean;
  regenerateSlug: boolean;
  ratio: number | null;
  removeOnReceive: boolean;
  takesSwaps: boolean;
};

export const EMPTY_DRAFT: ListDraft = {
  name: "",
  description: "",
  listType: "general",
  currency: "",
  linkedListId: null,
  profileAddress: null,
  isProfileBind: false,
  matchSale: true,
  matchHave: true,
  gridColumns: null,
  hideSerial: false,
  regenerateSlug: false,
  ratio: null,
  removeOnReceive: true,
  takesSwaps: false,
};

export function listDraftSchema() {
  return z
    .object({
      name: z.string().trim().min(1, m.common_validation_required_name()).max(256),
      description: z.string().max(5000),
      currency: z.string(),
      listType: z.enum(["general", "sale", "have", "want"]),
      profileAddress: z.string().nullable(),
      isProfileBind: z.boolean(),
      linkedListId: z.number().nullable(),
      matchSale: z.boolean(),
      matchHave: z.boolean(),
    })
    .superRefine((draft, ctx) => {
      if (draft.listType === "sale" && !CURRENCY_RE.test(draft.currency)) {
        ctx.addIssue({
          code: "custom",
          path: ["currency"],
          message: m.list_create_currency_invalid(),
        });
      }
      if (draft.isProfileBind && draft.profileAddress === null) {
        ctx.addIssue({
          code: "custom",
          path: ["profileAddress"],
          message: m.list_create_profile_required(),
        });
      }
    });
}

export function toCreateInput(draft: ListDraft) {
  const isProfileBind = ["have", "sale"].includes(draft.listType) && draft.isProfileBind;

  return {
    name: draft.name.trim(),
    description: normalizeUserText(draft.description),
    currency: draft.listType === "sale" ? draft.currency.toUpperCase() : null,
    listType: draft.listType,
    linkedListId: ["have", "want"].includes(draft.listType) ? draft.linkedListId : null,
    profileAddress: draft.profileAddress,
    isProfileBind,
    matchSale: draft.matchSale,
    matchHave: draft.matchHave,
    hideSerial: draft.hideSerial,
    removeOnReceive: draft.listType === "want" && draft.removeOnReceive,
    takesSwaps: draft.listType === "sale" && isProfileBind && draft.takesSwaps,
  };
}

export function toEditInput(
  slug: string,
  draft: ListDraft,
  storedRatio: number | null = null,
  storedOpenTo: OpenTo | null = null,
  storedSaleOpenTo: SaleOpenTo | null = null,
) {
  const {
    listType: _type,
    isProfileBind: _bind,
    linkedListId: _link,
    matchSale: _sale,
    matchHave: _have,
    takesSwaps: _swaps,
    ...rest
  } = toCreateInput(draft);
  const openTo = openToOf(draft);
  const ratio = draft.ratio === 1 ? null : draft.ratio;
  const saleOpenTo: SaleOpenTo = draft.takesSwaps ? "both" : "sell";
  return {
    slug,
    ...rest,
    gridColumns: draft.gridColumns,
    regenerateSlug: draft.regenerateSlug,
    ...(takesRatio(draft.listType) && ratio !== storedRatio && { ratio }),
    ...(draft.listType === "want" &&
      storedOpenTo !== null &&
      openTo !== storedOpenTo && { openTo }),
    ...(draft.listType === "sale" &&
      storedSaleOpenTo !== null &&
      saleOpenTo !== storedSaleOpenTo && { saleOpenTo }),
  };
}

export type ListUrl = { nickname: string; profileSlug: string; listSlug: string };

/** `Select` has no value for "cleared", so the empty choice carries its own. */
export const NONE = "__none__";

export const LIST_TYPES: ListType[] = ["general", "have", "want", "sale"];

export const isListType = (value: unknown): value is ListType =>
  LIST_TYPES.some((type) => type === value);

export const LIST_TYPE_DESC: Record<ListType, () => string> = {
  general: m.list_create_general_list_desc,
  sale: m.list_create_sale_list_desc,
  have: m.list_create_have_list_desc,
  want: m.list_create_want_list_desc,
};

export const isBindable = (type: ListType) => type === "have" || type === "sale";

export function listTypePatch(
  draft: ListDraft,
  next: ListType | null,
  profiles: readonly { address: string }[],
): Pick<ListDraft, "listType" | "linkedListId" | "profileAddress" | "isProfileBind"> {
  const listType = next ?? "general";
  const nextBindable = isBindable(listType);
  const entering = nextBindable && !isBindable(draft.listType);
  const profileAddress = entering
    ? (draft.profileAddress ?? profiles[0]?.address ?? null)
    : draft.profileAddress;
  return {
    listType,
    linkedListId: null,
    profileAddress,
    isProfileBind: nextBindable && profileAddress !== null && (entering || draft.isProfileBind),
  };
}

export function profilePatch(
  draft: ListDraft,
  next: string | null,
): Pick<ListDraft, "profileAddress" | "isProfileBind"> {
  const profileAddress = next === null || next === NONE ? null : next;
  return {
    profileAddress,
    isProfileBind: profileAddress === null ? false : draft.isProfileBind,
  };
}

export function profileLabel(
  address: string,
  profiles: readonly { address: string; nickname: string | null }[],
): string {
  return displayNickname(
    address,
    profiles.find((p) => isSameAddress(p.address, address))?.nickname,
  );
}

export function bindNote(
  draft: ListDraft,
  mode: "create" | "edit",
  profileCount: number,
): "link" | "off" | null {
  if (!isBindable(draft.listType) || mode !== "create") return null;
  if (profileCount === 0) return "link";
  return draft.isProfileBind ? null : "off";
}

export function slugFieldValue(url: ListUrl, regenerate: boolean, preview: string | undefined) {
  return regenerate ? (preview ?? "") : url.profileSlug;
}

export type StoredList = Awaited<ReturnType<typeof client.list.find>>;

export function toDraft(list: StoredList): ListDraft {
  return {
    name: list.name,
    description: list.description ?? "",
    listType: list.listType,
    currency: list.currency ?? "",
    linkedListId: list.linkedListId,
    profileAddress: list.profileAddress,
    isProfileBind: list.isProfileBind,
    matchSale: list.matchSale,
    matchHave: list.matchHave,
    gridColumns: list.gridColumns,
    hideSerial: list.hideSerial,
    regenerateSlug: false,
    ratio: list.ratio,
    removeOnReceive: list.removeOnReceive,
    takesSwaps: list.takesSwaps ?? false,
  };
}
