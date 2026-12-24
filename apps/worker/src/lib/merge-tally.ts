import {
  type Anchor,
  type AnchorConflict,
  type AnchorRefusal,
  type AnchorSetAside,
  type AnchorShift,
  type ConfirmedSerial,
  mergeAnchors,
} from "./cosmo-anchors";
import { foreignSpans } from "./serial-math";

type Merge = {
  anchors: Anchor[];
  conflicts: AnchorConflict[];
  shifts: AnchorShift[];
  setAside: AnchorSetAside[];
  refused: AnchorRefusal[];
};
type Reported = Pick<Merge, "conflicts" | "refused"> & Partial<Pick<Merge, "shifts" | "setAside">>;

export function withConfirmed(
  manual: Anchor[],
  confirmed: ConfirmedSerial[] | undefined,
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  foreign?: ReadonlySet<number>,
): Merge {
  if (!confirmed || confirmed.length === 0) {
    return { anchors: manual, conflicts: [], shifts: [], setAside: [], refused: [] };
  }
  return mergeAnchors({ manual, confirmed, rows, batches, foreign });
}

// From the merged anchors: a manual anchor the reads outvote would hide the drop they show.
export function foreignSpansToRead(
  manual: Anchor[],
  confirmed: ConfirmedSerial[] | undefined,
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
) {
  return foreignSpans(rows, batches, withConfirmed(manual, confirmed, rows, batches).anchors);
}

const byToken = (a: { tokenId: number }, b: { tokenId: number }) => a.tokenId - b.tokenId;

export function mergeTally() {
  const byKey = new Map<string, Required<Reported>>();
  const written = new Set<string>();
  const merges = () => [...byKey.values()];
  return {
    record(key: string, { conflicts, refused, shifts = [], setAside = [] }: Reported) {
      if (conflicts.length + refused.length + shifts.length + setAside.length === 0) {
        byKey.delete(key);
      } else byKey.set(key, { conflicts, refused, shifts, setAside });
    },
    wrote: (key: string) => void written.add(key),
    conflicts: () =>
      merges()
        .flatMap((m) => m.conflicts)
        .toSorted(byToken),
    shifts: () =>
      merges()
        .flatMap((m) => m.shifts)
        .toSorted(byToken),
    writtenShifts: () =>
      [...byKey].flatMap(([key, m]) => (written.has(key) ? m.shifts : [])).toSorted(byToken),
    setAside: () =>
      merges()
        .flatMap((m) => m.setAside)
        .toSorted(byToken),
    refused: () =>
      merges()
        .flatMap((m) => m.refused)
        .toSorted(byToken),
  };
}
export type MergeTally = ReturnType<typeof mergeTally>;

const LISTED = 20;

function capped(items: (string | number)[]) {
  const more = items.length > LISTED ? ` +${items.length - LISTED} more` : "";
  return `${items.slice(0, LISTED).join(", ")}${more}`;
}

const tokenList = (items: { tokenId: number }[]) =>
  `(tokens ${capped(items.map((c) => c.tokenId))})`;

export function tallyWarning(tally: MergeTally, shifts = tally.shifts()): string | null {
  const conflicts = tally.conflicts();
  const setAside = tally.setAside();
  const refused = tally.refused();
  if (conflicts.length + shifts.length + setAside.length + refused.length === 0) return null;
  const parts: string[] = [];
  if (conflicts.length > 0) {
    parts.push(
      `${conflicts.length} disagree with a manual anchor, v1 serial or another confirmed serial of their batch ${tokenList(conflicts)}`,
    );
  }
  if (shifts.length > 0) {
    parts.push(
      `${shifts.length} used at another serial than the v1 serials and manual anchors of their batch give ${tokenList(shifts)}`,
    );
  }
  if (setAside.length > 0) {
    parts.push(
      `${setAside.length} manual anchor(s) set aside for the confirmed serials of their batch (${capped(
        setAside.map((a) => `token ${a.tokenId}: ${a.serial}, now ${a.instead ?? "none"}`),
      )})`,
    );
  }
  if (refused.length > 0) parts.push(`${refused.length} refused`);
  return `confirmed serials: ${parts.join("; ")}`;
}

export function tallyDetails(tally: MergeTally): string[] {
  return [
    ...tally
      .conflicts()
      .map((c) =>
        c.pinnedSerial === null
          ? `confirmed serial ${c.objektNo} of ${c.tokenId} conflicts with another confirmed serial of its batch`
          : `confirmed serial ${c.objektNo} of ${c.tokenId} conflicts: pinned ${c.pinnedSerial}`,
      ),
    ...tally
      .shifts()
      .map(
        (s) =>
          `confirmed serial ${s.objektNo} of ${s.tokenId} used: the v1 serials and manual anchors of its batch alone give ${s.pinnedSerial ?? "none"}`,
      ),
    ...tally
      .setAside()
      .map(
        (a) =>
          `manual anchor ${a.serial} of ${a.tokenId} set aside: the confirmed serials give ${a.instead ?? "none"}`,
      ),
    ...tally
      .refused()
      .map((r) => `confirmed serial ${r.objektNo} of ${r.tokenId} refused: ${r.reason}`),
  ];
}
