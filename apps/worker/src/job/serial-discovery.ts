import { fetchMetadataV3, normalizeV3 } from "@repo/cosmo/server/metadata";
import { slugifyObjekt } from "@repo/lib";

import { limiter } from "@/lib/limiter";
import { probeWindow } from "@/lib/serial-math";
import { countedLookup, type LookupBeat } from "@/lib/token-lookup";

const BATCH_SIZE = 20;
const MAX_LOOKUPS_IN_FLIGHT = 20;

const inTurn = limiter(MAX_LOOKUPS_IN_FLIGHT);

export function lookupToken(tokenId: number, targetSlug: string, beat: LookupBeat) {
  const fetchSlug = async () => {
    const raw = await fetchMetadataV3(String(tokenId));
    return slugifyObjekt(normalizeV3(raw, String(tokenId)).objekt.collectionId);
  };
  return inTurn(() => countedLookup(fetchSlug, targetSlug, beat));
}

export async function findBoundaryTokenId(
  targetCollectionId: string,
  startTokenId: number,
  direction: -1,
  beat: LookupBeat,
  maxOffset?: number,
): Promise<number | null>;

export async function findBoundaryTokenId(
  targetCollectionId: string,
  startTokenId: number,
  direction: 1,
  beat: LookupBeat,
): Promise<number>;

export async function findBoundaryTokenId(
  targetCollectionId: string,
  startTokenId: number,
  direction: 1,
  beat: LookupBeat,
  maxOffset: number,
): Promise<number | null>;

export async function findBoundaryTokenId(
  targetCollectionId: string,
  startTokenId: number,
  direction: -1 | 1,
  beat: LookupBeat,
  maxOffset?: number,
): Promise<number | null> {
  const targetSlug = slugifyObjekt(targetCollectionId);

  for (let offset = 0; ; offset += BATCH_SIZE) {
    const batch = probeWindow(startTokenId, direction, offset, maxOffset, BATCH_SIZE);

    if (batch.length === 0) break;

    const results = await Promise.all(
      batch.map((tokenId) => lookupToken(tokenId, targetSlug, beat)),
    );

    const foreign = results.indexOf("foreign");
    if (foreign !== -1) return batch[foreign]! - direction;
  }

  return null;
}

const INITIAL_BACKWARD_CAP = 10000;

export async function discoverBatches(
  targetCollectionId: string,
  presentTokenIds: number[],
  beat: LookupBeat,
  resumeFromStart?: number,
): Promise<{ start: number; end: number }[]> {
  const all = [...new Set(presentTokenIds)].sort((a, b) => a - b);
  const sorted = resumeFromStart === undefined ? all : all.filter((t) => t >= resumeFromStart);
  if (sorted.length === 0) return [];

  const batches: { start: number; end: number }[] = [];

  let batchStart =
    resumeFromStart ??
    (await findBoundaryTokenId(targetCollectionId, sorted[0]!, -1, beat, INITIAL_BACKWARD_CAP)) ??
    sorted[0]!;

  for (let i = 0; i < sorted.length; i++) {
    const cur = sorted[i]!;
    const next = sorted[i + 1];

    if (next === undefined) {
      batches.push({ start: batchStart, end: cur });
      break;
    }

    const gap = next - cur;
    if (gap <= 1) continue;

    const scannedEnd = await findBoundaryTokenId(targetCollectionId, cur, 1, beat, gap - 1);

    if (scannedEnd === null) continue;

    batches.push({ start: batchStart, end: scannedEnd });
    batchStart = (await findBoundaryTokenId(targetCollectionId, next, -1, beat, gap - 1)) ?? next;
  }

  return batches;
}
