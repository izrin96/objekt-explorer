import {
  type Anchor,
  type AnchorConflict,
  type AnchorRefusal,
  type ConfirmedSerial,
  mergeAnchors,
} from "./cosmo-anchors";

type Merge = { anchors: Anchor[]; conflicts: AnchorConflict[]; refused: AnchorRefusal[] };

export function withConfirmed(
  manual: Anchor[],
  confirmed: ConfirmedSerial[] | undefined,
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
): Merge {
  if (!confirmed || confirmed.length === 0) return { anchors: manual, conflicts: [], refused: [] };
  return mergeAnchors({ manual, confirmed, rows, batches });
}

export function mergeTally() {
  const byKey = new Map<string, Pick<Merge, "conflicts" | "refused">>();
  return {
    record(key: string, merge: Pick<Merge, "conflicts" | "refused">) {
      if (merge.conflicts.length === 0 && merge.refused.length === 0) byKey.delete(key);
      else byKey.set(key, { conflicts: merge.conflicts, refused: merge.refused });
    },
    conflicts: () =>
      [...byKey.values()].flatMap((m) => m.conflicts).toSorted((a, b) => a.tokenId - b.tokenId),
    refused: () =>
      [...byKey.values()].flatMap((m) => m.refused).toSorted((a, b) => a.tokenId - b.tokenId),
  };
}
export type MergeTally = ReturnType<typeof mergeTally>;

const LISTED = 20;

export function tallyWarning(tally: MergeTally): string | null {
  const conflicts = tally.conflicts();
  const refused = tally.refused();
  if (conflicts.length === 0 && refused.length === 0) return null;
  const ids = conflicts.slice(0, LISTED).map((c) => c.tokenId);
  const more = conflicts.length > LISTED ? ` +${conflicts.length - LISTED} more` : "";
  const parts: string[] = [];
  if (conflicts.length > 0) {
    parts.push(
      `${conflicts.length} disagree with a manual anchor, v1 serial or another confirmed serial of their batch (tokens ${ids.join(", ")}${more})`,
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
      .refused()
      .map((r) => `confirmed serial ${r.objektNo} of ${r.tokenId} refused: ${r.reason}`),
  ];
}
