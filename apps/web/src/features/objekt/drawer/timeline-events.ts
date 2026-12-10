import type { SerialTransfer } from "@repo/api/schemas/collections";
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

export function toTimeline(rows: SerialTransfer[]): TimelineEvent[] {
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
