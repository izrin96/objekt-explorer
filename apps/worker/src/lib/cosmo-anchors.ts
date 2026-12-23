import { V1_CUTOFF_MS } from "@repo/lib/serial";

import { checkManualAnchor, computeOfflineSerials, MAX_UNMINTED_SEPARATORS } from "./serial-math";

export const COSMO_ANCHOR_NOTE = "Cosmo objektNo from a connected account";

export type Anchor = { tokenId: number; serial: number; note: string; addedAt: string };
export type ConfirmedSerial = { tokenId: string | number; objektNo: number; observedAt: string };
export type AnchorConflict = { tokenId: number; objektNo: number; pinnedSerial: number | null };
export type AnchorShift = AnchorConflict;
export type AnchorRefusal = { tokenId: number; objektNo: number; reason: string };

function consistentInBatch(confirmed: { tokenId: number; objektNo: number }[]) {
  return new Set(confirmed.map((c) => c.objektNo - c.tokenId)).size <= 1;
}

// The count (serial minus token id) only drops along a batch: a token reserved for another
// collection takes no serial, and nothing adds one.
function fitTogether(anchors: { tokenId: number; serial: number }[], ownTokens: number[]) {
  const sorted = anchors.toSorted((a, b) => a.tokenId - b.tokenId);
  return sorted.every((b, i) => {
    const a = sorted[i - 1];
    if (!a) return true;
    const between = b.tokenId - a.tokenId - 1;
    const drop = between + 1 - (b.serial - a.serial);
    const notOwn = between - ownTokens.filter((t) => t > a.tokenId && t < b.tokenId).length;
    return drop >= 0 && drop <= Math.min(MAX_UNMINTED_SEPARATORS, notOwn);
  });
}

export function mergeAnchors(input: {
  manual: Anchor[];
  confirmed: ConfirmedSerial[];
  rows: { id: string; serial: number; mintedAt: string }[];
  batches: { start: number; end: number }[];
}) {
  const { manual, rows, batches } = input;
  const conflicts: AnchorConflict[] = [];
  const shifts: AnchorShift[] = [];
  const refused: AnchorRefusal[] = [];
  const kept: Anchor[] = [];
  const confirmed = input.confirmed
    .map((c) => ({ tokenId: Number(c.tokenId), objektNo: c.objektNo, observedAt: c.observedAt }))
    .sort((a, b) => a.tokenId - b.tokenId);

  type Pin = { serials: Map<string, number>; hasV1: boolean; inBatch: typeof rows };
  const pinned = new Map<number, Pin | null>();
  const pinOf = (bi: number) => {
    if (pinned.has(bi)) return pinned.get(bi)!;
    const batch = batches[bi]!;
    const inBatch = rows.filter((o) => {
      const tid = Number.parseInt(o.id);
      return tid >= batch.start && tid <= batch.end;
    });
    const hasV1 = inBatch.some((o) => o.serial > 0 && Date.parse(o.mintedAt) < V1_CUTOFF_MS);
    const hasManual = manual.some((a) => a.tokenId >= batch.start && a.tokenId <= batch.end);
    const pin =
      hasV1 || hasManual
        ? {
            serials: new Map(
              computeOfflineSerials(inBatch, [batch], V1_CUTOFF_MS, manual).map(
                (c) => [c.id, c.serial] as const,
              ),
            ),
            hasV1,
            inBatch,
          }
        : null;
    pinned.set(bi, pin);
    return pin;
  };

  const candidates: { c: (typeof confirmed)[number]; bi: number }[] = [];
  const besideManual = new Map<number, (typeof confirmed)[number][]>();
  for (const c of confirmed) {
    const onToken = manual.find((a) => a.tokenId === c.tokenId);
    if (onToken) {
      if (onToken.serial !== c.objektNo) {
        conflicts.push({ tokenId: c.tokenId, objektNo: c.objektNo, pinnedSerial: onToken.serial });
      }
      continue;
    }
    const bi = batches.findIndex((b) => c.tokenId >= b.start && c.tokenId <= b.end);
    if (bi === -1) {
      refused.push({
        tokenId: c.tokenId,
        objektNo: c.objektNo,
        reason: "outside every stored batch",
      });
      continue;
    }
    const batchPin = pinOf(bi);
    const own = rows.find((o) => Number.parseInt(o.id) === c.tokenId);
    if (batchPin && own && !batchPin.hasV1) {
      besideManual.set(bi, [...(besideManual.get(bi) ?? []), c]);
      continue;
    }
    if (batchPin && own) {
      const pinnedSerial = batchPin.serials.get(own.id);
      if (pinnedSerial === undefined) {
        refused.push({
          tokenId: c.tokenId,
          objektNo: c.objektNo,
          reason: "its pinned batch gives it no serial",
        });
      } else if (pinnedSerial !== c.objektNo) {
        conflicts.push({ tokenId: c.tokenId, objektNo: c.objektNo, pinnedSerial });
      }
      continue;
    }
    candidates.push({ c, bi });
  }

  for (const [bi, reads] of besideManual) {
    const batch = batches[bi]!;
    const { serials, inBatch } = pinOf(bi)!;
    const fromReads = reads.map((c) => ({
      tokenId: c.tokenId,
      serial: c.objektNo,
      note: COSMO_ANCHOR_NOTE,
      addedAt: c.observedAt,
    }));
    const joined = [
      ...manual.filter((a) => a.tokenId >= batch.start && a.tokenId <= batch.end),
      ...fromReads,
    ];
    const numbered = new Set(
      computeOfflineSerials(inBatch, [batch], V1_CUTOFF_MS, joined).map((s) => s.id),
    );
    const fits =
      fitTogether(
        joined,
        inBatch.map((o) => Number.parseInt(o.id)),
      ) && [...serials.keys()].every((id) => numbered.has(id));
    if (fits) kept.push(...fromReads);
    for (const { tokenId, objektNo } of reads) {
      const pinnedSerial = serials.get(String(tokenId)) ?? null;
      if (pinnedSerial === objektNo) continue;
      if (fits) shifts.push({ tokenId, objektNo, pinnedSerial });
      else if (pinnedSerial !== null) conflicts.push({ tokenId, objektNo, pinnedSerial });
      else refused.push({ tokenId, objektNo, reason: "its pinned batch gives it no serial" });
    }
  }

  const present = new Set(rows.map((o) => Number.parseInt(o.id)));
  const inconsistent = new Set<number>();
  for (const bi of new Set(candidates.map((x) => x.bi))) {
    const inBatch = candidates.filter((x) => x.bi === bi && present.has(x.c.tokenId));
    if (!consistentInBatch(inBatch.map((x) => x.c))) inconsistent.add(bi);
  }

  for (const { c, bi } of candidates) {
    if (inconsistent.has(bi) && present.has(c.tokenId)) {
      conflicts.push({ tokenId: c.tokenId, objektNo: c.objektNo, pinnedSerial: null });
      continue;
    }
    const anchor = { tokenId: c.tokenId, serial: c.objektNo };
    const reason = checkManualAnchor(rows, batches, anchor, [...manual, ...kept]);
    if (reason) {
      refused.push({ tokenId: c.tokenId, objektNo: c.objektNo, reason });
      continue;
    }
    kept.push({ ...anchor, note: COSMO_ANCHOR_NOTE, addedAt: c.observedAt });
  }

  return {
    anchors: kept.length === 0 ? manual : [...manual, ...kept],
    conflicts,
    shifts,
    refused,
  };
}
