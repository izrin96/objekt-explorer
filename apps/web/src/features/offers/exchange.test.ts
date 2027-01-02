import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  decideCount,
  exchangeGroups,
  filterCounts,
  findMatches,
  legStatus,
  needsYouCount,
  openingSide,
} from "./exchange";
import { confirmed, copy, leg, trade, verified } from "./trade-fixture";

const collection = (member: string, collectionNo: string) =>
  fromPartial<ValidObjekt>({ member, collectionNo, artist: "triples", season: "Atom01" });

const collections = {
  "seoah-203z": collection("SeoAh", "203Z"),
  "kaede-301a": collection("Kaede", "301A"),
};

const keys = (groups: ReturnType<typeof exchangeGroups>) =>
  groups.map((group) => [group.key, group.profile?.name ?? null, group.legs.length]);

describe("legStatus", () => {
  test("a leg the viewer can send needs them", () => {
    expect(legStatus(leg(), false)).toEqual({ chip: "sendThis", needsYou: true, warning: null });
  });

  test("a different copy waits on the receiver, not the giver", () => {
    expect(legStatus(leg({ fromYou: false, substitutes: [copy()] }), false).needsYou).toBe(true);
    expect(legStatus(leg({ substitutes: [copy()] }), false).needsYou).toBe(false);
  });

  test("stuck and away are warnings on a waiting leg only", () => {
    const away = { at: "2026-10-12T12:00:00.000Z", breaksAt: "2026-10-13T12:00:00.000Z" };
    expect(legStatus(leg({ stuck: true }), false)).toEqual({
      chip: "waiting",
      needsYou: false,
      warning: "stuck",
    });
    expect(legStatus(leg({ fromYou: false, away }), false).warning).toBe("away");
    expect(legStatus(leg({ away }), true).warning).toBeNull();
  });
});

describe("exchangeGroups", () => {
  const give = [
    leg(),
    leg(),
    leg({ stuck: true }),
    verified(),
    leg({ fromYou: true, substitutes: [copy()] }),
  ];

  test("groups in spec order and drops empty ones", () => {
    expect(keys(exchangeGroups(give, { ended: false, collections }))).toEqual([
      ["send", null, 2],
      ["stuck", null, 1],
      ["waiting", null, 1],
      ["verified", null, 1],
    ]);
  });

  test("an owed objekt that can't be sent waits on nobody; theirs still waits on them", () => {
    const legs = [leg({ stuck: true }), leg({ fromYou: false, stuck: true })];
    expect(keys(exchangeGroups(legs, { ended: false, collections }))).toEqual([
      ["stuck", null, 1],
      ["waiting", null, 1],
    ]);
    expect(filterCounts(legs, false)).toEqual({ all: 2, needsYou: 0, waiting: 1, verified: 0 });
  });

  test("Decide on these holds different copies waiting on the viewer", () => {
    const get = [leg({ fromYou: false, substitutes: [copy()] }), leg({ fromYou: false })];
    expect(keys(exchangeGroups(get, { ended: false, collections }))).toEqual([
      ["decide", null, 1],
      ["waiting", null, 1],
    ]);
  });

  test("a leg marked as received groups under Verified and needs nobody", () => {
    const legs = [confirmed({ fromYou: false }), leg({ fromYou: false })];
    expect(legStatus(legs[0]!, false)).toMatchObject({ chip: "confirmed", needsYou: false });
    expect(keys(exchangeGroups(legs, { ended: false, collections }))).toEqual([
      ["waiting", null, 1],
      ["verified", null, 1],
    ]);
  });

  test("an ended trade's unsent legs group under Not sent", () => {
    expect(keys(exchangeGroups([leg(), verified()], { ended: true, collections }))).toEqual([
      ["verified", null, 1],
      ["notSent", null, 1],
    ]);
  });

  test("filters keep only their groups", () => {
    expect(keys(exchangeGroups(give, { ended: false, filter: "needsYou", collections }))).toEqual([
      ["send", null, 2],
    ]);
    expect(keys(exchangeGroups(give, { ended: false, filter: "waiting", collections }))).toEqual([
      ["waiting", null, 1],
    ]);
    expect(exchangeGroups(give, { ended: false, filter: "verified", collections })).toHaveLength(1);
  });

  test("find matches member and collection code, ignoring case", () => {
    const legs = [leg({ collectionSlug: "seoah-203z" }), leg({ collectionSlug: "kaede-301a" })];
    const found = (find: string) =>
      exchangeGroups(legs, { ended: false, find, collections }).flatMap((group) =>
        group.legs.map((l) => l.collectionSlug),
      );
    expect(found("seoah")).toEqual(["seoah-203z"]);
    expect(found("301a")).toEqual(["kaede-301a"]);
    expect(found("  ")).toHaveLength(2);
    expect(found("nobody")).toEqual([]);
  });

  test("find falls back to the slug while a collection is unknown", () => {
    expect(findMatches(leg({ collectionSlug: "lynn-101z" }), "LYNN", collections)).toBe(true);
  });

  test("find takes a season by its short and its full name", () => {
    const cool = fromPartial<ValidObjekt>({
      member: "DoHun",
      collectionNo: "101Z",
      artist: "idntt",
      season: "Cool27",
    });
    for (const text of ["co27", "cool27", "cool27 101", "101z", "dohun"]) {
      expect(findMatches(leg({ collectionSlug: "cool" }), text, { cool })).toBe(true);
    }
    expect(findMatches(leg({ collectionSlug: "cool" }), "a26", { cool })).toBe(false);
  });

  test("Send these splits by profile only for two or more, any copy last", () => {
    const main = { address: "0xa", name: "izrin96" };
    const alt = { address: "0xb", name: "izrin96_b" };
    const split = [
      leg({ heldBy: main }),
      leg({ heldBy: alt }),
      leg({ heldBy: main }),
      leg({ objektId: null, heldBy: null }),
    ];
    expect(keys(exchangeGroups(split, { ended: false, collections }))).toEqual([
      ["send", "izrin96", 2],
      ["send", "izrin96_b", 1],
      ["send", null, 1],
    ]);
    expect(exchangeGroups(split, { ended: false, collections }).at(-1)?.anyCopy).toBe(true);
    const unheld = [leg({ heldBy: main }), leg({ heldBy: alt }), leg(), leg({ objektId: null })];
    const groups = exchangeGroups(unheld, { ended: false, collections });
    expect(keys(groups)).toEqual([
      ["send", "izrin96", 1],
      ["send", "izrin96_b", 1],
      ["send", null, 1],
      ["send", null, 1],
    ]);
    expect(groups.map((group) => group.anyCopy ?? false)).toEqual([false, false, false, true]);
    const one = [leg({ heldBy: main }), leg({ heldBy: main })];
    expect(keys(exchangeGroups(one, { ended: false, collections }))).toEqual([["send", null, 2]]);
  });
});

describe("counts", () => {
  test("Needs you counts owed legs and different copies waiting on the viewer", () => {
    const legs = [
      leg(),
      leg(),
      leg({ fromYou: false, substitutes: [copy()] }),
      leg({ fromYou: false }),
      verified({ fromYou: false }),
    ];
    expect(filterCounts(legs, false)).toEqual({ all: 5, needsYou: 3, waiting: 1, verified: 1 });
    expect(needsYouCount(trade({ legs }))).toBe(3);
  });

  test("nothing needs the viewer once the trade ended", () => {
    expect(needsYouCount(trade({ status: "cancelled", legs: [leg()] }))).toBe(0);
  });

  test("To decide counts what the partner sent in place of an owed objekt, while the trade runs", () => {
    const legs = [
      leg(),
      leg({ stuck: true }),
      verified(),
      verified({ fromYou: false, substitutes: [copy()] }),
      leg({ substitutes: [copy()] }),
      leg({ fromYou: false }),
      leg({ fromYou: false, substitutes: [copy()] }),
      leg({ fromYou: false, substitutes: [copy({ status: "declined" })] }),
      leg({ fromYou: false, state: "closed", substitutes: [copy()] }),
    ];
    expect(decideCount(legs, false)).toBe(1);
    expect(decideCount(legs, true)).toBe(0);
  });
});

describe("a banned partner who still owes", () => {
  const profile = (address: string) => ({ address, name: address });
  const held = [
    leg({ hold: true, heldBy: profile("a") }),
    leg({ hold: true, heldBy: profile("b") }),
    leg({ hold: true, stuck: true }),
    verified(),
  ];

  test("what the viewer owes is one held group, whichever profile holds it", () => {
    expect(keys(exchangeGroups(held, { ended: false, collections }))).toEqual([
      ["hold", null, 2],
      ["stuck", null, 1],
      ["verified", null, 1],
    ]);
  });

  test("nothing held needs the viewer", () => {
    expect(filterCounts(held, false)).toEqual({ all: 4, needsYou: 0, waiting: 0, verified: 1 });
    expect(needsYouCount(trade({ legs: held }))).toBe(0);
  });

  test("a copy to decide still does, and opens its side", () => {
    const t = trade({ legs: [...held, leg({ fromYou: false, substitutes: [copy()] })] });
    expect(needsYouCount(t)).toBe(1);
    expect(openingSide(t)).toBe("get");
  });
});

describe("openingSide", () => {
  test("opens on You get when only a different copy there needs the viewer", () => {
    const legs = [verified(), leg({ fromYou: false, substitutes: [copy()] })];
    expect(openingSide(trade({ legs }))).toBe("get");
  });

  test("You give wins when both sides need the viewer", () => {
    expect(
      openingSide(trade({ legs: [leg(), leg({ fromYou: false, substitutes: [copy()] })] })),
    ).toBe("give");
  });

  test("You get by default and on an ended trade", () => {
    expect(openingSide(trade({ legs: [verified(), leg({ fromYou: false })] }))).toBe("get");
    expect(openingSide(trade({ status: "failed", legs: [leg()] }))).toBe("get");
  });
});

describe("different copies on closed and verified legs", () => {
  const substitutes = [copy({ status: "declined" }), copy({ acceptBy: null })];
  const closed = leg({ fromYou: false, open: false, state: "closed", substitutes });
  const done = verified({ fromYou: false, substitutes });

  test("nothing counts as to decide or as needing the viewer", () => {
    const legs = [closed, done];
    expect(decideCount(legs, true)).toBe(0);
    expect(filterCounts(legs, true)).toEqual({ all: 2, needsYou: 0, waiting: 0, verified: 1 });
    expect(keys(exchangeGroups(legs, { ended: true, collections }))).toEqual([
      ["verified", null, 1],
      ["notSent", null, 1],
    ]);
    expect(needsYouCount(trade({ status: "failed", legs }))).toBe(0);
    expect(decideCount([done], false)).toBe(0);
  });
});
