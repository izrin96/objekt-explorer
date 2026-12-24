import type { ObjektWriteModes } from "@repo/lib/cosmo-objekt-writes";
import { V1_CUTOFF_MS } from "@repo/lib/serial";

import { preAssignedCollections } from "./serial-constants";

const NUMBERED_WITHIN_MS = 60 * 60 * 1000;
const FIRST_TRY_WITHIN_MS = 60 * 60 * 1000;
const EXAMPLES = 5;

export const KNOWN_REPEATS = [
  { slug: "atom01-jiwoo-108a", serial: 3078 },
  { slug: "atom01-hyerin-105a", serial: 647 },
];
const repeatKey = (o: { slug: string; serial: number }) => `${o.slug} ${o.serial}`;
const knownRepeats = new Set(KNOWN_REPEATS.map(repeatKey));

type Shown = { tokenId: string; slug: string; serial: number };

export type SerialCheckInput = {
  zeros: { tokenId: string; slug: string; mintedAt: string }[];
  confirmedReads: {
    tokenId: string;
    slug: string;
    objektNo: number;
    due: boolean;
    checkedAt: string | null;
    observedAt: string;
  }[];
  shownOfReads: Map<string, { serial: number; onOffline: "online" | "offline" }>;
  repeatHolders: (Shown & { mintedAt: string })[];
  anchors: { tokenId: number; serial: number; own?: true }[];
};

export type WrongSerials = {
  comparedReads: number;
  unnumbered: { tokenId: string; slug: string }[];
  contradicted: (Shown & { objektNo: number })[];
  repeated: { slug: string; serial: number; tokenIds: string[] }[];
};

const afterCutoff = (mintedAt: string) => Date.parse(mintedAt) >= V1_CUTOFF_MS;

export function findWrongSerials(
  { zeros, confirmedReads, shownOfReads, repeatHolders, anchors }: SerialCheckInput,
  modes: Pick<ObjektWriteModes, "anchors" | "onlineAnchors">,
  now: number,
): WrongSerials {
  const anchorOf = new Map(anchors.map((a) => [String(a.tokenId), a.serial]));
  const readOf = new Map(confirmedReads.map((r) => [r.tokenId, r.objektNo]));

  const unnumbered = zeros
    .filter((o) => afterCutoff(o.mintedAt) && Date.parse(o.mintedAt) < now - NUMBERED_WITHIN_MS)
    .map(({ tokenId, slug }) => ({ tokenId, slug }));

  const compared = confirmedReads.flatMap((read) => {
    const shown = shownOfReads.get(read.tokenId);
    if (!shown || shown.serial === 0) return [];
    // every sync renews `observed_at`, so a wait longer than the time between syncs would never end
    const awaitingFirstTry =
      read.due &&
      read.checkedAt === null &&
      Date.parse(read.observedAt) > now - FIRST_TRY_WITHIN_MS;
    if (awaitingFirstTry) return [];
    const online = shown.onOffline === "online" && !preAssignedCollections.includes(read.slug);
    if (!(online ? modes.onlineAnchors : modes.anchors)) return [];
    return [
      { tokenId: read.tokenId, slug: read.slug, serial: shown.serial, objektNo: read.objektNo },
    ];
  });
  const contradicted = compared.filter(
    (o) => o.serial !== o.objektNo && anchorOf.get(o.tokenId) !== o.serial,
  );

  const outOfCount = new Set(anchors.filter((a) => a.own).map((a) => String(a.tokenId)));
  const calculated = (o: SerialCheckInput["repeatHolders"][number]) =>
    afterCutoff(o.mintedAt) &&
    readOf.get(o.tokenId) !== o.serial &&
    anchorOf.get(o.tokenId) !== o.serial;
  const counted = repeatHolders.filter((o) => !outOfCount.has(o.tokenId));
  const repeated = [...Map.groupBy(counted, repeatKey)]
    .filter(([key, group]) => !knownRepeats.has(key) && group.length > 1 && group.some(calculated))
    .map(([, group]) => ({
      slug: group[0]!.slug,
      serial: group[0]!.serial,
      tokenIds: group.map((o) => o.tokenId),
    }));

  return { comparedReads: compared.length, unnumbered, contradicted, repeated };
}

function listed<T>(items: T[], show: (item: T) => string, separator: string) {
  const more = items.length > EXAMPLES ? `${separator}+${items.length - EXAMPLES} more` : "";
  return items.slice(0, EXAMPLES).map(show).join(separator) + more;
}

export function wrongSerialsReport({ unnumbered, contradicted, repeated }: WrongSerials) {
  const parts: string[] = [];
  if (unnumbered.length > 0) {
    const examples = listed(unnumbered, (o) => `${o.slug} token ${o.tokenId}`, ", ");
    parts.push(`${unnumbered.length} objekt(s) still at #0 (${examples})`);
  }
  if (contradicted.length > 0) {
    const examples = listed(
      contradicted,
      (o) => `${o.slug} token ${o.tokenId}: shown #${o.serial}, Cosmo #${o.objektNo}`,
      ", ",
    );
    parts.push(`${contradicted.length} Cosmo read(s) disagree (${examples})`);
  }
  if (repeated.length > 0) {
    const examples = listed(
      repeated,
      (r) => `${r.slug} #${r.serial}: tokens ${listed(r.tokenIds, String, " ")}`,
      ", ",
    );
    parts.push(`${repeated.length} calculated repeat(s) (${examples})`);
  }
  return parts.length > 0 ? `wrong serials: ${parts.join("; ")}` : null;
}
