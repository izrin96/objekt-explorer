import { indexer } from "@repo/db/indexer";
import { addressMap } from "@repo/db/indexer/schema";
import { isNull } from "drizzle-orm";

import { pendingAddresses } from "../../lib/pending-parties";

/** Both sides of every unapplied `address_map` entry; a handful of rows through the partial index. */
export async function readPendingAddresses() {
  const entries = await indexer
    .select({ abstractAddress: addressMap.abstractAddress, baseAddress: addressMap.baseAddress })
    .from(addressMap)
    .where(isNull(addressMap.appliedAt));
  return pendingAddresses(entries);
}
