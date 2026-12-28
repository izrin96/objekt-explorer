import type { SummaryObjekt } from "@repo/cosmo/session-parse";
import { slugifyObjekt } from "@repo/lib";
import { V1_CUTOFF_MS } from "@repo/lib/serial";

import { preAssignedCollections } from "./serial-constants";

export type IndexerObjekt = {
  owner: string;
  mintedAt: Date | string;
  receivedAt: Date | string;
  slug: string;
  onOffline: "online" | "offline";
  serial: number;
};

export function serialEligible(
  read: { slug: string; receivedAt: Date | string | null },
  indexerObjekt: Omit<IndexerObjekt, "owner" | "serial"> | null | undefined,
): boolean | null {
  if (!indexerObjekt) return null;
  if (indexerObjekt.slug !== read.slug) return false;
  if (new Date(indexerObjekt.mintedAt).getTime() < V1_CUTOFF_MS) return false;
  if (read.receivedAt === null) return null;
  return new Date(indexerObjekt.receivedAt).getTime() === new Date(read.receivedAt).getTime()
    ? true
    : null;
}

export function serialDue(
  eligible: boolean | null,
  objektNo: number,
  indexerObjekt: Pick<IndexerObjekt, "slug" | "onOffline" | "serial"> | null | undefined,
) {
  if (eligible === false) return false;
  if (!indexerObjekt) return true;
  const online =
    indexerObjekt.onOffline === "online" && !preAssignedCollections.includes(indexerObjekt.slug);
  return !online || indexerObjekt.serial !== objektNo;
}

export type ObservedRow = {
  tokenId: string;
  slug: string;
  objektNo: number;
  transferable: boolean;
  nonTransferableReason: string | null;
  usedForGrid: boolean;
  serialEligible: boolean | null;
  serialDue: boolean;
  chainHeight: number;
  observedAt: string;
  receivedAt: string | null;
  /** null when the session's owner has not agreed to it, or Cosmo sent no such field */
  variant: string | null;
};

export function observationsOf(
  objekts: SummaryObjekt[],
  { cosmoAddress, variantConsented }: { cosmoAddress: string; variantConsented: boolean },
  indexerObjekts: Map<string, IndexerObjekt>,
  chainHeight: number,
  observedAt: string,
) {
  const session = cosmoAddress.toLowerCase();
  const skipped = { notMinted: 0, otherOwner: 0, holderMismatch: 0, duplicate: 0 };
  const byToken = new Map<string, ObservedRow>();
  for (const o of objekts) {
    if (o.status !== "minted") {
      skipped.notMinted++;
      continue;
    }
    if (o.owner.toLowerCase() !== session) {
      skipped.otherOwner++;
      continue;
    }
    const indexed = indexerObjekts.get(o.tokenId);
    if (indexed && indexed.owner.toLowerCase() !== session) {
      skipped.holderMismatch++;
      continue;
    }
    const slug = slugifyObjekt(o.collectionId);
    // kept as the indexer gave it, at full precision, since the guarded write compares it exactly
    const receivedAt = !indexed
      ? null
      : typeof indexed.receivedAt === "string"
        ? indexed.receivedAt
        : indexed.receivedAt.toISOString();
    if (byToken.has(o.tokenId)) {
      skipped.duplicate++;
      byToken.delete(o.tokenId);
    }
    const eligible = serialEligible({ slug, receivedAt }, indexed);
    byToken.set(o.tokenId, {
      tokenId: o.tokenId,
      slug,
      objektNo: o.objektNo,
      transferable: o.transferable,
      nonTransferableReason: o.nonTransferableReason,
      usedForGrid: o.usedForGrid,
      serialEligible: eligible,
      serialDue: serialDue(eligible, o.objektNo, indexed),
      chainHeight,
      observedAt,
      receivedAt,
      variant: variantConsented ? o.variant : null,
    });
  }
  return { rows: [...byToken.values()], skipped };
}
