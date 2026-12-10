import { V1_CUTOFF_MS } from "@repo/lib/serial";

import type { AnchorConflict, AnchorRefusal, ConfirmedSerial } from "./cosmo-anchors";
import type { ManualAnchor } from "./serial-math";

type OnlineAnchor = { tokenId: string; serial: number };

const runsBackwards = (anchors: { tokenId: number; serial: number }[]) => {
  let highest = 0;
  return anchors
    .toSorted((a, b) => a.tokenId - b.tokenId)
    .some((a) => {
      if (a.serial < highest) return true;
      highest = a.serial;
      return false;
    });
};

const postCutoffIds = (rows: { id: string; mintedAt: string }[], headSkip: boolean) => {
  const sorted = rows.toSorted((a, b) => Number(a.id) - Number(b.id));
  const headId = headSkip ? sorted[0]?.id : undefined;
  return new Set(
    sorted
      .filter((r) => r.id !== headId && Date.parse(r.mintedAt) >= V1_CUTOFF_MS)
      .map((r) => r.id),
  );
};

export function onlineAnchors(
  confirmed: ConfirmedSerial[],
  rows: { id: string; mintedAt: string }[],
  headSkip: boolean,
  manual: readonly ManualAnchor[],
) {
  const postCutoff = postCutoffIds(rows, headSkip);

  const refused: AnchorRefusal[] = [];
  const pinned: ManualAnchor[] = [];
  for (const m of manual) {
    if (postCutoff.has(String(m.tokenId))) pinned.push(m);
    else {
      refused.push({
        tokenId: m.tokenId,
        objektNo: m.serial,
        reason: "manual anchor not on a post-cutoff token of the collection",
      });
    }
  }
  const pinnedIds = new Set(pinned.map((m) => m.tokenId));

  const kept: { tokenId: number; objektNo: number }[] = [];
  for (const c of confirmed) {
    const tokenId = Number(c.tokenId);
    if (pinnedIds.has(tokenId)) continue;
    if (postCutoff.has(String(tokenId))) kept.push({ tokenId, objektNo: c.objektNo });
    else refused.push({ tokenId, objektNo: c.objektNo, reason: "not found in the collection" });
  }
  kept.sort((a, b) => a.tokenId - b.tokenId);

  const fromReads = kept.map((k) => ({ tokenId: k.tokenId, serial: k.objektNo }));
  const backwards = runsBackwards([...fromReads, ...pinned]);
  const used = backwards ? pinned : [...fromReads, ...pinned];
  const anchors: OnlineAnchor[] = used
    .toSorted((a, b) => a.tokenId - b.tokenId)
    .map((a) => ({ tokenId: String(a.tokenId), serial: a.serial }));
  const conflicts: AnchorConflict[] = backwards
    ? kept.map((k) => ({ tokenId: k.tokenId, objektNo: k.objektNo, pinnedSerial: null }))
    : [];
  return { anchors, conflicts, refused };
}

export function checkOnlineManualAnchor(
  rows: { id: string; mintedAt: string; serial: number }[],
  headSkip: boolean,
  anchor: ManualAnchor,
  stored: readonly ManualAnchor[],
): string | null {
  if (!Number.isInteger(anchor.serial) || anchor.serial < 1) {
    return `serial ${anchor.serial} is below 1`;
  }
  const highestPre = rows.reduce(
    (max, r) => (Date.parse(r.mintedAt) < V1_CUTOFF_MS && r.serial > max ? r.serial : max),
    0,
  );
  if (anchor.serial <= highestPre) {
    return `serial ${anchor.serial} is not above the highest pre-cutoff serial ${highestPre}`;
  }
  if (!rows.some((r) => Number(r.id) === anchor.tokenId)) {
    return `token ${anchor.tokenId} not found in the collection`;
  }
  if (!postCutoffIds(rows, headSkip).has(String(anchor.tokenId))) {
    return `token ${anchor.tokenId} was minted before the v1 cutoff or holds the head serial 0`;
  }
  const others = stored.filter((a) => a.tokenId !== anchor.tokenId);
  if (runsBackwards([...others, anchor])) {
    return `serial ${anchor.serial} on token ${anchor.tokenId} runs backwards against another manual anchor`;
  }
  return null;
}
