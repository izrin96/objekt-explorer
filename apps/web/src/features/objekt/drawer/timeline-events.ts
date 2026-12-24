import type { SerialTransfer, SerialTransfersOutput } from "@repo/api/schemas/collections";
import { Addresses } from "@repo/lib";

export type EventKind = "mint" | "transfer" | "spin";

export const EVENT_COLOR: Record<EventKind, string> = {
  mint: "bg-event-mint",
  transfer: "bg-event-transfer",
  spin: "bg-event-spin",
};

export type TimelineEvent = {
  id: string;
  kind: EventKind;
  owner: string;
  address: string;
  mono: boolean;
  at: Date;
};

function toTimeline(rows: SerialTransfer[]): TimelineEvent[] {
  return rows.map((row, index) => {
    const spun = row.to.toLowerCase() === Addresses.SPIN;
    const kind: EventKind = spun ? "spin" : index === rows.length - 1 ? "mint" : "transfer";
    return {
      id: row.id,
      kind,
      owner: spun ? "COSMO" : (row.nickname ?? row.to),
      address: row.to,
      mono: !spun && !row.nickname,
      at: new Date(row.timestamp),
    };
  });
}

export type SerialObjekt = {
  tokenId: string;
  owner: string;
  nickname: string | null;
  transferable: boolean;
  events: TimelineEvent[];
};

export function serialObjekts({
  objekts,
  transfers,
}: Pick<SerialTransfersOutput, "objekts" | "transfers">): SerialObjekt[] {
  return objekts.map(({ tokenId, owner, transferable }) => {
    const rows = transfers.filter((row) => row.tokenId === tokenId);
    return {
      tokenId,
      owner,
      nickname: rows.find((row) => row.to.toLowerCase() === owner.toLowerCase())?.nickname ?? null,
      transferable,
      events: toTimeline(rows),
    };
  });
}

export function mintedAtOf(objekt: SerialObjekt | undefined): Date | null {
  const first = objekt?.events.at(-1);
  return first?.kind === "mint" ? first.at : null;
}
