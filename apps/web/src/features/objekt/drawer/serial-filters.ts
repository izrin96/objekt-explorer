import type { SerialsOutput } from "@repo/api/schemas/collections";
import type { ObjektVersion } from "@repo/lib/reprint";

export const SERIAL_STATUSES = ["all", "transferable", "untransferable", "kept", "spun"] as const;
export type SerialStatus = (typeof SERIAL_STATUSES)[number];
export type SerialVersion = ObjektVersion | "all";

type Tally = { copies: number; spun: number; untransferable: number; reprints: number };

export type SerialTallies = Map<number, Tally>;

const WITH_STATUS: Record<SerialStatus, (tally: Tally) => number> = {
  all: (t) => t.copies,
  transferable: (t) => t.copies - t.spun - t.untransferable,
  untransferable: (t) => t.untransferable,
  kept: (t) => t.copies - t.spun,
  spun: (t) => t.spun,
};

const WITH_VERSION: Record<SerialVersion, (tally: Tally) => number> = {
  all: (t) => t.copies,
  original: (t) => t.copies - t.reprints,
  reprint: (t) => t.reprints,
};

export function tallySerials({
  serials,
  spun,
  untransferable,
  reprints,
}: SerialsOutput): SerialTallies {
  const tallies: SerialTallies = new Map();
  for (const serial of serials) {
    const tally = tallies.get(serial);
    if (tally) tally.copies++;
    else tallies.set(serial, { copies: 1, spun: 0, untransferable: 0, reprints: 0 });
  }
  const add = (list: number[], key: Exclude<keyof Tally, "copies">) => {
    for (const serial of list) {
      const tally = tallies.get(serial);
      if (tally) tally[key]++;
    }
  };
  add(spun, "spun");
  add(untransferable, "untransferable");
  add(reprints, "reprints");
  return tallies;
}

/**
 * Each serial once, in the order of `serials`. The lists don't say which of two copies sharing a
 * serial is which, so status and version are matched separately; RS serials run on from the
 * originals', so such a pair is almost always one version.
 */
export function fittingSerials(
  tallies: SerialTallies,
  status: SerialStatus,
  version: SerialVersion,
): number[] {
  const fitting: number[] = [];
  for (const [serial, tally] of tallies) {
    if (WITH_STATUS[status](tally) > 0 && WITH_VERSION[version](tally) > 0) fitting.push(serial);
  }
  return fitting;
}
