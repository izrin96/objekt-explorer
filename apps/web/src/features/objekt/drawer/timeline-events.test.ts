import { describe, expect, test } from "bun:test";

import type { SerialTransfersOutput } from "@repo/api/schemas/collections";
import { Addresses } from "@repo/lib";

import { keptSerials, serialObjekts } from "./timeline-events";

const row = (id: string, tokenId: string, to: string, day: number, nickname?: string) => ({
  id,
  tokenId,
  to,
  timestamp: `2026-01-0${day}T00:00:00.000Z`,
  nickname,
});

const shared: Pick<SerialTransfersOutput, "objekts" | "transfers"> = {
  objekts: [
    { tokenId: "20", owner: "0xBB", transferable: true },
    { tokenId: "10", owner: Addresses.SPIN, transferable: false },
  ],
  transfers: [
    row("t4", "20", "0xbb", 4, "bee"),
    row("t3", "10", Addresses.SPIN, 3),
    row("t2", "20", "0xcc", 2),
    row("t1", "10", "0xaa", 1, "ay"),
  ],
};

describe("serialObjekts", () => {
  test("keeps each objekt's history apart when two share a serial", () => {
    const seen = serialObjekts(shared).map((o) => [
      o.tokenId,
      o.nickname,
      o.events.map((e) => `${e.id} ${e.kind}`),
    ]);
    expect(seen).toEqual([
      ["20", "bee", ["t4 transfer", "t2 mint"]],
      ["10", null, ["t3 spin", "t1 mint"]],
    ]);
  });

  test("a serial nothing has is no objekt", () => {
    expect(serialObjekts({ objekts: [], transfers: [] })).toEqual([]);
  });
});

describe("keptSerials", () => {
  test("keeps a serial while one of its objekts is not spun", () => {
    expect(keptSerials([4, 5, 5, 6, 7, 7], [5, 6, 7, 7])).toEqual([4, 5]);
  });
});
