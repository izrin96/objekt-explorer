import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { normalizeCurrency } from "@repo/lib/currency";
import { eq, sql } from "drizzle-orm";

import { refuse } from "../../lib/refuse";
import type { EditListInput } from "../../schemas/list";
import {
  type OpenToFlags,
  openToEdit,
  pairRefusesOpenTo,
  saleOpenToEdit,
} from "../../schemas/open-to";
import { takesRatio } from "../../schemas/trade-ratio";
import { bumpTradeVersions } from "../moderation/safety-cache";
import { assertProfileOwned } from "../profile";
import { postPartnerSql } from "../trade/lists";
import { generateProfileSlug, PAIR_MESSAGES } from "./create";
import { findOwnedList } from "./read";
import { lockPosts, lockTradeLists, touchList, writePosts } from "./shared";

function openToColumns(flags: OpenToFlags) {
  const keep = pairRefusesOpenTo(flags)
    ? sql`(${lists.discoverable} OR ${postPartnerSql("lists")} IS NOT NULL)`
    : sql`${lists.discoverable}`;
  return {
    matchSale: sql<boolean>`CASE WHEN ${keep} THEN ${lists.matchSale} ELSE ${flags.matchSale}::boolean END`,
    matchHave: sql<boolean>`CASE WHEN ${keep} THEN ${lists.matchHave} ELSE ${flags.matchHave}::boolean END`,
  };
}

function takesSwapsColumn(takesSwaps: boolean) {
  const keep = takesSwaps
    ? sql`${lists.discoverable}`
    : sql`(${lists.discoverable} OR ${postPartnerSql("lists")} IS NOT NULL)`;
  return sql<boolean>`CASE WHEN ${keep} THEN ${lists.takesSwaps} ELSE ${takesSwaps}::boolean END`;
}

export async function editList(userId: string, input: EditListInput) {
  const [found, profileCheck] = await Promise.allSettled([
    findOwnedList(input.slug, userId),
    input.profileAddress ? assertProfileOwned(input.profileAddress, userId) : undefined,
  ]);
  if (found.status === "rejected") throw found.reason;
  const list = found.value;

  if (list.listType === "sale" && !input.currency) {
    refuse("BAD_REQUEST", "list_currency_required", "Currency is required for sale lists");
  }
  if (input.ratio != null && !takesRatio(list.listType)) {
    refuse("BAD_REQUEST", "list_ratio_list_type", "Only have and want lists take a ratio");
  }
  const openTo = openToEdit(list, input.openTo);
  if (openTo.action === "refuse") {
    refuse("BAD_REQUEST", "list_pair_buying_only", PAIR_MESSAGES.list_pair_buying_only);
  }
  const saleOpenTo = saleOpenToEdit(list, input.saleOpenTo);
  if (saleOpenTo.action === "refuse") {
    refuse("BAD_REQUEST", "list_sale_links_sell_only", PAIR_MESSAGES.list_sale_links_sell_only);
  }

  if (!list.isProfileBind && profileCheck.status === "rejected") throw profileCheck.reason;

  let profileSlug: string | null = null;
  const effectiveProfileAddress = list.isProfileBind ? list.profileAddress : input.profileAddress;
  if (effectiveProfileAddress && !list.postOnly) {
    const address = effectiveProfileAddress.toLowerCase();
    const keepSlug =
      !input.regenerateSlug &&
      list.profileSlug !== null &&
      list.profileAddress?.toLowerCase() === address;
    profileSlug = keepSlug
      ? list.profileSlug
      : await generateProfileSlug(input.name, list.slug, address, list.id);
  }

  const save = (run: Pick<typeof db, "update">) =>
    run
      .update(lists)
      .set({
        name: list.postOnly ? undefined : input.name,
        gridColumns: input.gridColumns,
        profileAddress: list.isProfileBind
          ? undefined
          : input.profileAddress
            ? input.profileAddress.toLowerCase()
            : null,
        description: input.description,
        currency:
          list.listType === "sale" && input.currency ? normalizeCurrency(input.currency) : null,
        profileSlug,
        hideSerial:
          ["sale", "have"].includes(list.listType) && list.isProfileBind ? input.hideSerial : false,
        ratio: takesRatio(list.listType) ? input.ratio : undefined,
        removeOnReceive: list.listType === "want" ? input.removeOnReceive : undefined,
        ...(openTo.action === "write" && openToColumns(openTo.flags)),
        ...(saleOpenTo.action === "write" && {
          takesSwaps: takesSwapsColumn(saleOpenTo.takesSwaps),
        }),
      })
      .where(eq(lists.id, list.id));
  const guardsPair =
    (openTo.action === "write" && pairRefusesOpenTo(openTo.flags)) ||
    (saleOpenTo.action === "write" && !saleOpenTo.takesSwaps);
  if (guardsPair) {
    await db.transaction(async (tx) => {
      await lockTradeLists(tx, userId);
      await save(tx);
    });
  } else {
    await save(db);
  }
  await touchList([list.id]);
}

export async function deleteList(userId: string, slug: string) {
  const list = await findOwnedList(slug, userId);
  if (list.listType === "general") {
    await db.delete(lists).where(eq(lists.id, list.id));
    await bumpTradeVersions([userId]);
    return;
  }

  const unpaired = await db.transaction(async (tx) => {
    const locked = await lockPosts(tx, userId);
    const unpaired = await writePosts(tx, userId, locked, { removed: [list.id] });
    await tx.delete(lists).where(eq(lists.id, list.id));
    return unpaired;
  });
  if (unpaired.length > 0) await touchList(unpaired);
  else await bumpTradeVersions([userId]);
}
