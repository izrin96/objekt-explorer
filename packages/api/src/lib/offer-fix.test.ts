import { describe, expect, test } from "bun:test";

import type { OfferCancelReason, OfferStatus } from "../schemas/offer";
import { canFix, cannotGo, fixGrants, setsInFix } from "./offer-fix";

describe("canFix", () => {
  const offer = {
    status: "cancelled" as OfferStatus,
    cancelReason: "reserved" as OfferCancelReason | null,
    fromUserId: "jin",
    toUserId: "mina",
    newest: true,
  };

  test("both people, for each way an objekt goes", () => {
    for (const cancelReason of ["reserved", "token_moved", "not_transferable"] as const) {
      expect(canFix({ ...offer, cancelReason }, "jin")).toBe(true);
      expect(canFix({ ...offer, cancelReason }, "mina")).toBe(true);
    }
  });

  test("not for a stranger", () => {
    expect(canFix(offer, "kaede")).toBe(false);
  });

  test("not for a block, a sanction or a deleted account", () => {
    for (const cancelReason of ["blocked", "sanction", "account_deleted", null] as const) {
      expect(canFix({ ...offer, cancelReason }, "jin")).toBe(false);
    }
  });

  test("not for an offer that ended another way", () => {
    for (const status of ["declined", "withdrawn", "expired", "open", "accepted"] as const) {
      expect(canFix({ ...offer, status }, "jin")).toBe(false);
    }
  });

  test("not once a newer offer exists", () => {
    expect(canFix({ ...offer, newest: false }, "jin")).toBe(false);
  });
});

const jins = (objektId: string | null, collectionSlug = "lynn") => ({
  objektId,
  collectionSlug,
  giverId: "jin",
});
const minas = (objektId: string | null, collectionSlug = "heejin") => ({
  objektId,
  collectionSlug,
  giverId: "mina",
});
const from = <T>(offerId: number, items: T[]) => items.map((item) => ({ ...item, offerId }));

describe("fixGrants", () => {
  const items = [jins("301"), jins("302"), minas("80")];

  test("the recipient keeps what the sender put up, and gives what they asked for", () => {
    const { kept, asked } = fixGrants({
      viewerId: "mina",
      items,
      partnerOffers: from(1, items),
      sent: new Map(),
    });
    expect([...kept]).toEqual([
      ["301", "lynn"],
      ["302", "lynn"],
    ]);
    expect(asked.objektIds).toEqual(new Set(["80"]));
  });

  test("the sender keeps nothing the other person never put up", () => {
    const { kept, asked } = fixGrants({
      viewerId: "jin",
      items,
      partnerOffers: [],
      sent: new Map(),
    });
    expect(kept.size).toBe(0);
    expect(asked.objektIds.size).toBe(0);
  });

  test("the one who countered keeps what the offer before it put up", () => {
    const { kept } = fixGrants({
      viewerId: "mina",
      items: [minas("80"), jins("302"), jins("303")],
      partnerOffers: from(1, [jins("302"), minas("81")]),
      sent: new Map(),
    });
    expect([...kept.keys()]).toEqual(["302"]);
  });

  test("an objekt the other person already sent is kept, a sent one of the viewer's is not an ask", () => {
    const { kept } = fixGrants({
      viewerId: "jin",
      items,
      partnerOffers: [],
      sent: new Map([
        ["80", "2026-10-26"],
        ["301", "2026-10-26"],
      ]),
    });
    expect([...kept.keys()]).toEqual(["80"]);
  });

  test("any copies asked for count as the most one offer asked", () => {
    const { asked } = fixGrants({
      viewerId: "mina",
      items,
      partnerOffers: [...from(1, [minas(null), minas(null)]), ...from(2, [minas(null)])],
      sent: new Map(),
    });
    expect(asked.anyCopy).toEqual(new Map([["heejin", 2]]));
    expect(asked.anyCopySlugs).toEqual(new Set(["heejin"]));
  });
});

describe("cannotGo", () => {
  const objekt = (owner: string, slug = "lynn", transferable = true) => ({
    owner,
    slug,
    transferable,
  });
  const live = (extra: Partial<Parameters<typeof cannotGo>[1]> = {}) => ({
    found: new Map([["301", objekt("0xjin")]]),
    holdersOf: (id: string) => new Set([`0x${id}`]),
    reserved: new Set<string>(),
    sent: new Map<string, string>(),
    ...extra,
  });

  test("one its giver holds can go, whatever ended the offer", () => {
    expect(cannotGo([jins("301")], live())).toEqual(new Set());
  });

  test("gone, unknown, stuck or in a trade", () => {
    const out = new Set(["301"]);
    const found = (row: ReturnType<typeof objekt>) => live({ found: new Map([["301", row]]) });
    expect(cannotGo([jins("301")], found(objekt("0xelse")))).toEqual(out);
    expect(cannotGo([jins("301")], live({ found: new Map() }))).toEqual(out);
    expect(cannotGo([jins("301")], found(objekt("0xjin", "lynn", false)))).toEqual(out);
    expect(cannotGo([jins("301")], live({ reserved: new Set(["301"]) }))).toEqual(out);
  });

  test("with the other person only when it was sent", () => {
    const found = new Map([["301", objekt("0xmina")]]);
    expect(cannotGo([jins("301")], live({ found }))).toEqual(new Set(["301"]));
    const sent = new Map([["301", "2026-10-26"]]);
    expect(cannotGo([jins("301")], live({ found, sent }))).toEqual(new Set());
  });

  test("an ask for any copy is never left out", () => {
    expect(cannotGo([jins(null)], live())).toEqual(new Set());
  });
});

describe("setsInFix", () => {
  const ask = (collectionSlug: string, objektId: string | null = null, listSlug = "spares") => ({
    collectionSlug,
    objektId,
    listSlug,
  });
  const entry = (
    collectionSlug: string,
    objektId: string | null,
    setId: number | null,
    hideSerial = false,
  ) => ({ listSlug: "spares", collectionSlug, objektId, setId, hideSerial });
  const set = (id: number, items: ReturnType<typeof ask>[]) => ({ id, listSlug: "spares", items });

  test("a whole set by its tokens, beside a loose ask", () => {
    const asks = [ask("a", "1"), ask("c", "3"), ask("b", "2")];
    const entries = [entry("a", "1", 7), entry("b", "2", 7), entry("c", "3", null)];
    const result = setsInFix(asks, entries, [set(7, [ask("a", "1"), ask("b", "2")])]);
    expect(result.sets.map(({ id }) => id)).toEqual([7]);
    expect(result.loose).toEqual([{ ask: ask("c", "3"), setGone: false }]);
  });

  test("part of a set that lost an objekt is marked, and no other set is added", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", 8, true),
      entry("d", "5", 8, true),
    ];
    const result = setsInFix([ask("a")], entries, [set(8, [ask("a"), ask("d")])]);
    expect(result.sets).toEqual([]);
    expect(result.loose).toEqual([{ ask: ask("a"), setGone: true }]);
  });

  test("a set on a list that hides serials, by collection", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", null, true),
    ];
    const whole = set(7, [ask("a"), ask("b")]);
    expect(setsInFix([ask("a"), ask("b")], entries, [whole]).sets).toEqual([whole]);
  });

  test("asks the list has loose copies for stay loose", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", null, true),
      entry("b", "5", null, true),
    ];
    const whole = set(7, [ask("a"), ask("b")]);
    const result = setsInFix([ask("a"), ask("b")], entries, [whole]);
    expect(result.sets).toEqual([]);
    expect(result.loose.map(({ setGone }) => setGone)).toEqual([false, false]);
  });

  test("an ask from a list that is off Trade belongs to no set", () => {
    const gone = { ...ask("a", "1"), listSlug: null };
    const result = setsInFix([gone], [entry("a", "1", 7)], [set(7, [ask("a", "1")])]);
    expect(result).toEqual({ sets: [], loose: [{ ask: gone, setGone: false }] });
  });
});
