import { V1_CUTOFF_MS } from "@repo/lib/serial";

import {
  anchorProblem,
  checkManualAnchor,
  computeOfflineSerials,
  countDrop,
  type ManualAnchor,
} from "./serial-math";

export const COSMO_ANCHOR_NOTE = "Cosmo objektNo from a connected account";

export type Anchor = ManualAnchor & { note: string; addedAt: string };
export type StoredSerial = Omit<Anchor, "own"> & { own?: true };
export type ConfirmedSerial = { tokenId: string | number; objektNo: number; observedAt: string };
export type AnchorConflict = { tokenId: number; objektNo: number; pinnedSerial: number | null };
export type AnchorShift = AnchorConflict;
export type AnchorSetAside = { tokenId: number; serial: number; instead: number | null };
export type AnchorRefusal = { tokenId: number; objektNo: number; reason: string };

const isAnchor = (entry: StoredSerial): entry is Anchor => entry.own !== true;

export function splitStored(stored: StoredSerial[]) {
  if (stored.every(isAnchor)) return { anchors: stored, own: [] };
  return { anchors: stored.filter(isAnchor), own: stored.filter((entry) => !isAnchor(entry)) };
}

type Row = { id: string; serial: number; mintedAt: string };
type Batch = { start: number; end: number };

const READS_TO_OUTVOTE = 2;

const isV1 = (o: Row) => o.serial > 0 && Date.parse(o.mintedAt) < V1_CUTOFF_MS;

function fitTogether(v1: ManualAnchor[], anchors: ManualAnchor[], minted: number[]) {
  const sorted = [
    ...v1.map((a) => ({ tid: a.tokenId, serial: a.serial, isV1: true })),
    ...anchors.map((a) => ({ tid: a.tokenId, serial: a.serial, isV1: false })),
  ].sort((a, b) => a.tid - b.tid);
  return sorted.every((b, i) => {
    const a = sorted[i - 1];
    return !a || (a.isV1 && b.isV1) || countDrop(a, b, minted) !== null;
  });
}

type Decision = { pinned: boolean; without: Map<number, number> } & (
  | { fits: true; reads: Anchor[]; setAside: AnchorSetAside[] }
  | { fits: false; countsClash: boolean }
);

function decideBatch(
  batch: Batch,
  inBatch: Row[],
  manual: Anchor[],
  reads: Anchor[],
  foreign: ReadonlySet<number> | undefined,
): Decision {
  const minted = inBatch.map((o) => Number.parseInt(o.id)).sort((a, b) => a - b);
  const v1 = inBatch
    .filter(isV1)
    .map((o) => ({ tokenId: Number.parseInt(o.id), serial: o.serial }));
  const numbering = (anchors: ManualAnchor[]) =>
    new Map(
      computeOfflineSerials(inBatch, [batch], V1_CUTOFF_MS, anchors, foreign).map(
        (s) => [Number.parseInt(s.id), s.serial] as const,
      ),
    );
  const keepsAll = (without: Map<number, number>, anchors: ManualAnchor[]) => {
    const numbered = numbering(anchors);
    return [...without.keys()].every((tid) => numbered.has(tid));
  };
  const beside = (kept: Anchor[]) => [
    ...kept,
    ...reads.filter((r) => !kept.some((m) => m.tokenId === r.tokenId && m.serial === r.serial)),
  ];

  const without = numbering(manual);
  const pinned = v1.length + manual.length > 0;
  const all = beside(manual);
  if (fitTogether(v1, all, minted) && keepsAll(without, all)) {
    return { fits: true, pinned, without, setAside: [], reads: all.slice(manual.length) };
  }

  const fromV1 = numbering([]);
  const outvotes =
    manual.length > 0 &&
    reads.length >= READS_TO_OUTVOTE &&
    fitTogether(v1, reads, minted) &&
    keepsAll(fromV1, reads);
  if (outvotes) {
    let kept: Anchor[] = [];
    for (const m of manual.toSorted((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt))) {
      const next = beside([...kept, m]);
      if (fitTogether(v1, next, minted) && keepsAll(fromV1, next)) kept = [...kept, m];
    }
    const used = beside(kept);
    const numbered = numbering(used);
    const setAside = manual
      .filter((m) => !kept.includes(m))
      .map((m) => ({
        tokenId: m.tokenId,
        serial: m.serial,
        instead: numbered.get(m.tokenId) ?? null,
      }));
    return { fits: true, pinned, without, setAside, reads: used.slice(kept.length) };
  }

  const countsClash = !fitTogether(v1, reads, minted);
  return { fits: false, pinned, without, countsClash };
}

export function mergeAnchors(input: {
  manual: Anchor[];
  confirmed: ConfirmedSerial[];
  rows: Row[];
  batches: Batch[];
  foreign?: ReadonlySet<number>;
}) {
  const { manual, rows, batches, foreign } = input;
  const conflicts: AnchorConflict[] = [];
  const shifts: AnchorShift[] = [];
  const setAside: AnchorSetAside[] = [];
  const refused: AnchorRefusal[] = [];
  const kept: Anchor[] = [];
  const rowOf = new Map(rows.map((o) => [Number.parseInt(o.id), o] as const));
  const isIn = (batch: Batch, tokenId: number) => tokenId >= batch.start && tokenId <= batch.end;

  const readsOf = new Map<Batch, Anchor[]>();
  const confirmed = input.confirmed
    .map((c) => ({
      tokenId: Number(c.tokenId),
      serial: c.objektNo,
      note: COSMO_ANCHOR_NOTE,
      addedAt: c.observedAt,
    }))
    .sort((a, b) => a.tokenId - b.tokenId);
  for (const read of confirmed) {
    const batch = batches.find((b) => isIn(b, read.tokenId));
    const own = rowOf.get(read.tokenId);
    if (batch && own && isV1(own)) {
      if (own.serial !== read.serial) {
        conflicts.push({ tokenId: read.tokenId, objektNo: read.serial, pinnedSerial: own.serial });
      }
      continue;
    }
    const reason = batch ? anchorProblem(own, read) : "outside every stored batch";
    if (!batch || reason) {
      refused.push({ tokenId: read.tokenId, objektNo: read.serial, reason: reason! });
      continue;
    }
    const list = readsOf.get(batch);
    if (list) list.push(read);
    else readsOf.set(batch, [read]);
  }

  for (const [batch, reads] of readsOf) {
    const inBatch = rows.filter((o) => isIn(batch, Number.parseInt(o.id)));
    const manualHere = manual.filter((a) => isIn(batch, a.tokenId));
    const decided = decideBatch(batch, inBatch, manualHere, reads, foreign);
    if (decided.fits) {
      kept.push(...decided.reads);
      setAside.push(...decided.setAside);
    }
    const firstReadProblem =
      decided.pinned || decided.fits || decided.countsClash
        ? null
        : checkManualAnchor(inBatch, [batch], reads[0]!, []);
    for (const read of reads) {
      const at = { tokenId: read.tokenId, objektNo: read.serial };
      if (!decided.pinned) {
        if (decided.fits) continue;
        if (firstReadProblem) refused.push({ ...at, reason: firstReadProblem });
        else conflicts.push({ ...at, pinnedSerial: null });
        continue;
      }
      const pinnedSerial = decided.without.get(read.tokenId) ?? null;
      if (pinnedSerial === read.serial) continue;
      if (decided.fits) shifts.push({ ...at, pinnedSerial });
      else if (pinnedSerial !== null) conflicts.push({ ...at, pinnedSerial });
      else refused.push({ ...at, reason: "its pinned batch gives it no serial" });
    }
  }

  const ignored = new Set(setAside.map((a) => a.tokenId));
  const usedManual = ignored.size > 0 ? manual.filter((a) => !ignored.has(a.tokenId)) : manual;
  return {
    anchors: kept.length > 0 ? [...usedManual, ...kept] : usedManual,
    conflicts,
    shifts,
    setAside,
    refused,
  };
}
