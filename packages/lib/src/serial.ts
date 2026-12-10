// Cosmo's v1 metadata, which carried the serial, shut down at this instant. Serials of objekts
// minted at or after it are populate-serial's estimate.
export const V1_CUTOFF_MS = Date.parse("2026-06-04T08:07:02Z");

export function isSerialEstimated(mintedAt: Date | string, anchored: boolean) {
  return !anchored && new Date(mintedAt).getTime() >= V1_CUTOFF_MS;
}

export function shownSerial(serial: number) {
  return serial > 0 ? serial : null;
}

// Seasons from before Modhaus reserved offline batches in whole 100-token
// blocks. The block rules do not hold for them; Atom01 is scattered, outside
// the batch model altogether.
export const preBlockSeasons = ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"];

export function isGridDrop(c: { season: string; collectionNo: string; onOffline: string }) {
  return (
    c.onOffline === "offline" && c.collectionNo.endsWith("A") && !preBlockSeasons.includes(c.season)
  );
}

export const OPEN_DROP_DAYS = 7;

export function dropStillMinting(input: {
  fitted: boolean;
  firstCreatedAt: Date | string;
  now: number;
}) {
  const age = input.now - new Date(input.firstCreatedAt).getTime();
  return !input.fitted && age < OPEN_DROP_DAYS * 24 * 60 * 60 * 1000;
}

const ESTIMATE_RANGE_MAX = 100;
const ESTIMATE_SLACK = 3;
export const ESTIMATE_LOOKAHEAD = 1000;

export type SerialEstimate = { min: number; max: number | null };

export function estimateSerials(input: {
  season: string;
  batches: { start: number; end: number }[];
  ceiling: number | null;
  topSerial: number;
  open?: boolean;
}): SerialEstimate | null {
  const { season, batches, ceiling, topSerial, open = false } = input;
  if (season === "Atom01" || batches.length === 0) return null;
  const fromRanges = rangeEstimate(season, batches, open ? null : ceiling);
  if (topSerial > (fromRanges.max ?? fromRanges.min)) return { min: topSerial, max: null };
  return { min: Math.max(fromRanges.min, topSerial), max: fromRanges.max };
}

function rangeEstimate(
  season: string,
  batches: { start: number; end: number }[],
  ceiling: number | null,
): SerialEstimate {
  const last = batches.at(-1)!;
  const closed = batches.slice(0, -1).reduce((n, b) => n + b.end - b.start + 1, 0);
  const length = last.end - last.start + 1;
  const atLeast = { min: closed + length, max: null };
  if (ceiling === null || ceiling <= last.end) return atLeast;

  const room = ceiling - 1 - last.end;
  const longest = length + room;
  if (!preBlockSeasons.includes(season)) {
    const block = [100, 50]
      .map((unit) => Math.floor(longest / unit) * unit)
      .find((size) => size >= length && longest - size <= ESTIMATE_SLACK);
    if (block !== undefined) return { min: closed + block, max: closed + block };
  }
  if (room <= ESTIMATE_SLACK) return { min: closed + length, max: closed + length };
  if (room > ESTIMATE_RANGE_MAX) return atLeast;
  return { min: closed + length, max: closed + longest };
}
