import { V1_CUTOFF_MS } from "./serial-math";

export type ProbeScope = "none" | "recent" | "all";

export const PROBE_SCOPES: readonly ProbeScope[] = ["none", "recent", "all"];

const RECENT_MS = 8 * 7 * 24 * 60 * 60 * 1000;

export function isRecent(newestMintedAt: number, now: number): boolean {
  return now - newestMintedAt <= RECENT_MS;
}

export type BatchEdges = {
  end: number | null;
  endNext: number | null;
  start: number;
  startPrev: number;
  afterOurs: number | null;
  beforeOurs: number | null;
};

type Batch = { start: number; end: number };

export function atRiskBatches<B extends Batch>(
  batches: readonly B[],
  anchors: readonly { tokenId: number }[],
  rows: readonly { id: string; serial: number; mintedAt: string }[],
): B[] {
  const isAnchored = (b: Batch) =>
    anchors.some((a) => a.tokenId >= b.start && a.tokenId <= b.end) ||
    rows.some((o) => {
      const tid = parseInt(o.id);
      return (
        o.serial > 0 && Date.parse(o.mintedAt) < V1_CUTOFF_MS && tid >= b.start && tid <= b.end
      );
    });
  return batches.filter((b) => !isAnchored(b));
}

export function batchEdges(
  batches: readonly Batch[],
  frontier: Batch,
  tokenIds: readonly number[],
): BatchEdges[] {
  return batches.map((b) => {
    const isFrontier = b === frontier;
    let firstOurs = Infinity;
    let lastOurs = -Infinity;
    for (const tid of tokenIds) {
      if (tid < b.start || tid > b.end) continue;
      if (tid < firstOurs) firstOurs = tid;
      if (tid > lastOurs) lastOurs = tid;
    }
    return {
      end: isFrontier ? null : b.end,
      endNext: isFrontier ? null : b.end + 1,
      start: b.start,
      startPrev: b.start - 1,
      afterOurs: !isFrontier && lastOurs >= b.start && lastOurs < b.end ? lastOurs + 1 : null,
      beforeOurs: firstOurs <= b.end && firstOurs > b.start ? firstOurs - 1 : null,
    };
  });
}

export function edgeTokens(edges: readonly BatchEdges[]): number[] {
  return [
    ...new Set(
      edges.flatMap((e) =>
        [e.end, e.endNext, e.start, e.startPrev, e.afterOurs, e.beforeOurs].filter(
          (tid): tid is number => tid !== null && tid >= 1,
        ),
      ),
    ),
  ];
}

export type EdgeJudgement = {
  reasons: string[];
  unknown: number[];
  foreign: number[];
};

export function judgeEdges(
  edges: BatchEdges[],
  ownerOf: ReadonlyMap<number, string>,
  collectionId: string,
): EdgeJudgement {
  const reasons: string[] = [];
  const unknown = new Set<number>();
  const foreign = new Set<number>();

  const side = (tid: number | null): "ours" | "foreign" | null => {
    if (tid === null) return null;
    if (tid < 1) return "foreign";
    const owner = ownerOf.get(tid);
    if (owner === undefined) {
      unknown.add(tid);
      return null;
    }
    if (owner === collectionId) return "ours";
    foreign.add(tid);
    return "foreign";
  };

  for (const e of edges) {
    if (side(e.end) === "foreign") reasons.push(`end ${e.end} is foreign (too big)`);
    if (side(e.endNext) === "ours") reasons.push(`end+1 ${e.endNext} is ours (too small)`);
    if (side(e.start) === "foreign") reasons.push(`start ${e.start} is foreign`);
    if (side(e.startPrev) === "ours") reasons.push(`start-1 ${e.startPrev} is ours (too small)`);
    if (side(e.afterOurs) === "foreign") {
      reasons.push(`gap token ${e.afterOurs} after last ours is foreign (end too big)`);
    }
    if (side(e.beforeOurs) === "foreign") {
      reasons.push(`gap token ${e.beforeOurs} below first ours is foreign (start too small)`);
    }
  }

  return { reasons, unknown: [...unknown], foreign: [...foreign] };
}
