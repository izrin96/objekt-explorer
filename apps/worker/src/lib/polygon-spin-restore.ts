import { createHash } from "node:crypto";

import { Addresses } from "@repo/lib";

export type PoolObjekt = {
  id: string;
  serial: number;
  mintedAt: string;
  receivedAt: string;
  slug: string;
};

export type SourceTransfer = {
  tokenId: string;
  timestamp: string;
  hash: string;
  from: string;
  to: string;
};

const isoOf = (value: string) => {
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : new Date(ms).toISOString();
};

export function parseObjektLine(line: string): PoolObjekt | null {
  const [id, serial, mintedAt, receivedAt, slug] = line.split("\t");
  const minted = mintedAt ? isoOf(mintedAt) : null;
  const received = receivedAt ? isoOf(receivedAt) : null;
  if (!id || !/^\d+$/.test(id) || !serial || !/^\d+$/.test(serial)) return null;
  if (!minted || !received || !slug) return null;
  return { id, serial: Number(serial), mintedAt: minted, receivedAt: received, slug };
}

const ADDRESS = /^0x[0-9a-f]{40}$/;

export function parseTransferLine(line: string): SourceTransfer | null {
  const [tokenId, timestamp, hash, from, to] = line.split("\t");
  const at = timestamp ? isoOf(timestamp) : null;
  if (!tokenId || !/^\d+$/.test(tokenId) || !at || !hash) return null;
  if (!from || !ADDRESS.test(from) || !to || !ADDRESS.test(to)) return null;
  return { tokenId, timestamp: at, hash, from, to };
}

export function parseMapLine(line: string): [polygon: string, abstract: string] | null {
  const [polygon, abstract] = line.split("\t");
  if (!polygon || !ADDRESS.test(polygon) || !abstract || !ADDRESS.test(abstract)) return null;
  return [polygon, abstract];
}

/** The Abstract wallet most of a Polygon wallet's tokens went to; a tie goes to the lower address. */
export function majorityWallets(counts: ReadonlyMap<string, ReadonlyMap<string, number>>) {
  const map = new Map<string, string>();
  for (const [polygon, receivers] of counts) {
    let best: string | undefined;
    let bestCount = 0;
    for (const [abstract, count] of receivers) {
      if (count > bestCount || (count === bestCount && best !== undefined && abstract < best)) {
        best = abstract;
        bestCount = count;
      }
    }
    if (best !== undefined) map.set(polygon, best);
  }
  return map;
}

export type AddressStep = "fixed" | "base" | "abstract" | "polygon";

export function mapAddress(
  polygon: string,
  abstractOf: ReadonlyMap<string, string>,
  baseOf: ReadonlyMap<string, string>,
): { address: string; step: AddressStep } {
  const address = polygon.toLowerCase();
  if (address === Addresses.NULL || address === Addresses.SPIN) return { address, step: "fixed" };
  const abstract = abstractOf.get(address);
  const base = baseOf.get(abstract ?? address);
  if (base !== undefined) return { address: base, step: "base" };
  return abstract === undefined
    ? { address, step: "polygon" }
    : { address: abstract, step: "abstract" };
}

/** Production renamed these collections after Polygon. */
export const currentSlug = (slug: string) => slug.replaceAll("möbius", "mobius");

/**
 * A UUIDv7 at the transfer's own time, its other bits from the row, so ids sort by time and the
 * same row always gets the same id.
 */
export function transferId(transfer: SourceTransfer) {
  const time = Date.parse(transfer.timestamp).toString(16).padStart(12, "0");
  const digest = createHash("sha256")
    .update(
      [transfer.tokenId, transfer.timestamp, transfer.hash, transfer.from, transfer.to].join("|"),
    )
    .digest("hex");
  const variant = ((Number.parseInt(digest[3]!, 16) & 0x3) | 0x8).toString(16);
  return (
    `${time.slice(0, 8)}-${time.slice(8)}-7${digest.slice(0, 3)}-` +
    `${variant}${digest.slice(4, 7)}-${digest.slice(7, 19)}`
  );
}

export type DumpSummary = { count: number; first: number; last: number; lastTo: string };

export function addToSummary(
  summary: DumpSummary | undefined,
  seconds: number,
  to: string,
): DumpSummary {
  if (!summary) return { count: 1, first: seconds, last: seconds, lastTo: to };
  summary.count += 1;
  if (seconds < summary.first) summary.first = seconds;
  if (seconds >= summary.last) {
    summary.last = seconds;
    summary.lastTo = to;
  }
  return summary;
}

/** Why the two dumps disagree about a token, or `null` when they agree. */
export function dumpsDisagree(a: DumpSummary | undefined, b: DumpSummary | undefined) {
  if (!a || !b) return "missing in one dump";
  if (a.count !== b.count) return `transfer count ${a.count} and ${b.count}`;
  if (a.first !== b.first) return "first transfer time";
  if (a.last !== b.last) return "last transfer time";
  if (a.lastTo !== b.lastTo) return "last receiver";
  return null;
}

export type ExistingObjekt = {
  owner: string;
  serial: number;
  mintedAt: string;
  collectionId: string | null;
};

export type ExistingTransfer = { id: string; from: string; timestamp: string };

export type TransferRow = {
  id: string;
  from: string;
  to: string;
  timestamp: string;
  tokenId: string;
  hash: string;
  objektId: string;
  collectionId: string;
};

export type TokenPlan =
  | { kind: "skip"; reason: string }
  | { kind: "done" }
  | {
      kind: "insert";
      objekt: {
        id: string;
        owner: string;
        mintedAt: string;
        receivedAt: string;
        serial: number;
        transferable: false;
        collectionId: string;
      };
      transfers: TransferRow[];
    }
  | {
      kind: "join";
      mintedAt: string;
      /** the Base mint row to turn into a transfer from the spin address, when there is one */
      baseMintId: string | null;
      serialDiffers: boolean;
      transfers: TransferRow[];
    };

export type TokenInput = {
  objekt: PoolObjekt;
  transfers: readonly SourceTransfer[];
  disagreement: string | undefined;
  collectionId: string | undefined;
  existing: ExistingObjekt | undefined;
  existingTransfers: readonly ExistingTransfer[];
};

export function planToken(input: TokenInput, mapSide: (polygon: string) => string): TokenPlan {
  const { objekt, existing } = input;
  if (input.disagreement) return { kind: "skip", reason: `dumps disagree: ${input.disagreement}` };
  if (input.transfers.length === 0) return { kind: "skip", reason: "no transfers" };
  const sameMint = (iso: string) => Date.parse(iso) === Date.parse(objekt.mintedAt);
  if (existing && sameMint(existing.mintedAt)) return { kind: "done" };

  const collectionId = existing?.collectionId ?? input.collectionId;
  if (!collectionId) return { kind: "skip", reason: `no collection ${objekt.slug}` };

  const transfers = input.transfers
    .map((transfer, order) => ({ transfer, order }))
    .sort(
      (a, b) =>
        Date.parse(a.transfer.timestamp) - Date.parse(b.transfer.timestamp) || a.order - b.order,
    )
    .map(({ transfer }) => ({
      id: transferId(transfer),
      from: mapSide(transfer.from),
      to: mapSide(transfer.to),
      timestamp: transfer.timestamp,
      tokenId: objekt.id,
      hash: transfer.hash,
      objektId: objekt.id,
      collectionId,
    }));

  if (!existing) {
    return {
      kind: "insert",
      objekt: {
        id: objekt.id,
        owner: Addresses.SPIN,
        mintedAt: objekt.mintedAt,
        receivedAt: objekt.receivedAt,
        serial: objekt.serial,
        transferable: false,
        collectionId,
      },
      transfers,
    };
  }

  const lastPolygon = Date.parse(input.transfers.at(-1)!.timestamp);
  const baseMint = input.existingTransfers
    .filter((row) => Date.parse(row.timestamp) > lastPolygon)
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))[0];
  return {
    kind: "join",
    mintedAt: objekt.mintedAt,
    baseMintId: baseMint && baseMint.from === Addresses.NULL ? baseMint.id : null,
    serialDiffers: existing.serial !== objekt.serial,
    transfers,
  };
}
