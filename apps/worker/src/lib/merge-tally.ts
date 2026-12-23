import {
  type Anchor,
  type AnchorConflict,
  type AnchorRefusal,
  type AnchorShift,
  type ConfirmedSerial,
  mergeAnchors,
} from "./cosmo-anchors";

type Merge = {
  anchors: Anchor[];
  conflicts: AnchorConflict[];
  shifts: AnchorShift[];
  refused: AnchorRefusal[];
};
type Reported = Pick<Merge, "conflicts" | "refused"> & { shifts?: AnchorShift[] };

export function withConfirmed(
  manual: Anchor[],
  confirmed: ConfirmedSerial[] | undefined,
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
): Merge {
  if (!confirmed || confirmed.length === 0) {
    return { anchors: manual, conflicts: [], shifts: [], refused: [] };
  }
  return mergeAnchors({ manual, confirmed, rows, batches });
}

export function mergeTally() {
  const byKey = new Map<string, Required<Reported>>();
  return {
    record(key: string, { conflicts, refused, shifts = [] }: Reported) {
      if (conflicts.length + refused.length + shifts.length === 0) byKey.delete(key);
      else byKey.set(key, { conflicts, refused, shifts });
    },
    conflicts: () =>
      [...byKey.values()].flatMap((m) => m.conflicts).toSorted((a, b) => a.tokenId - b.tokenId),
    shifts: () =>
      [...byKey.values()].flatMap((m) => m.shifts).toSorted((a, b) => a.tokenId - b.tokenId),
    refused: () =>
      [...byKey.values()].flatMap((m) => m.refused).toSorted((a, b) => a.tokenId - b.tokenId),
  };
}
export type MergeTally = ReturnType<typeof mergeTally>;

const LISTED = 20;

function tokenList(items: { tokenId: number }[]) {
  const ids = items.slice(0, LISTED).map((c) => c.tokenId);
  const more = items.length > LISTED ? ` +${items.length - LISTED} more` : "";
  return `(tokens ${ids.join(", ")}${more})`;
}

export function tallyWarning(tally: MergeTally): string | null {
  const conflicts = tally.conflicts();
  const shifts = tally.shifts();
  const refused = tally.refused();
  if (conflicts.length + shifts.length + refused.length === 0) return null;
  const parts: string[] = [];
  if (conflicts.length > 0) {
    parts.push(
      `${conflicts.length} disagree with a manual anchor, v1 serial or another confirmed serial of their batch ${tokenList(conflicts)}`,
    );
  }
  if (shifts.length > 0) {
    parts.push(
      `${shifts.length} used at another count than their manual anchor ${tokenList(shifts)}`,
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
          `confirmed serial ${s.objektNo} of ${s.tokenId} used: its manual anchor alone gives ${s.pinnedSerial ?? "none"}`,
      ),
    ...tally
      .refused()
      .map((r) => `confirmed serial ${r.objektNo} of ${r.tokenId} refused: ${r.reason}`),
  ];
}
