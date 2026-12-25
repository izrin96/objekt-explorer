import { describe, expect, test } from "bun:test";

import {
  type HeldCopy,
  type PricedEntry,
  type SaleEntryAsk,
  heldCopies,
  saleAsksOf,
} from "./offer-sale-asks";

const KRW = (price: number | null, qyop = false): SaleEntryAsk => ({
  price,
  qyop,
  currency: "KRW",
});

const entry = (
  over: Partial<PricedEntry> & Pick<PricedEntry, "objektId" | "ask">,
): PricedEntry => ({
  listSlug: "spares",
  collectionSlug: "seoyeon-204z",
  hideSerial: false,
  ...over,
});

const copy = (id: string, slug = "seoyeon-204z", spare = true): HeldCopy => ({ id, slug, spare });

describe("saleAsksOf", () => {
  test("an unpriced copy reads null, apart from a copy the list does not list", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "40", collectionSlug: "kaede-105z", ask: KRW(null) })],
      [copy("40", "kaede-105z"), copy("41", "kaede-105z")],
    );
    expect(prices.spares!.objekts).toEqual({ "40": null });
    expect("41" in prices.spares!.objekts).toBe(false);
    expect(prices.spares!.any).toEqual({ "kaede-105z": { unpriced: true } });
  });

  test("a QYOP copy", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "1203", collectionSlug: "hyerin-301z", ask: KRW(null, true) })],
      [copy("1203", "hyerin-301z")],
    );
    expect(prices.spares!.objekts).toEqual({ "1203": "qyop" });
    expect(prices.spares!.any).toEqual({ "hyerin-301z": { qyop: true } });
  });

  test("a QYOP entry's stored price counts for nothing", () => {
    const prices = saleAsksOf([entry({ objektId: "1203", ask: KRW(5000, true) })], [copy("1203")]);
    expect(prices.spares!.objekts["1203"]).toBe("qyop");
    expect(prices.spares!.any["seoyeon-204z"]).toEqual({ qyop: true });
  });

  test("unpriced is set when one copy in scope has no price", () => {
    const prices = saleAsksOf(
      [
        entry({ objektId: "537", ask: KRW(6000) }),
        entry({ objektId: "812", ask: KRW(null) }),
        entry({ objektId: "900", ask: KRW(null, true) }),
      ],
      [copy("537"), copy("812"), copy("900")],
    );
    expect(prices.spares!.any["seoyeon-204z"]).toEqual({
      price: { min: 6000, max: 6000 },
      qyop: true,
      unpriced: true,
    });
  });

  test("a priced named copy", () => {
    const prices = saleAsksOf([entry({ objektId: "537", ask: KRW(6000) })], [copy("537")]);
    expect(prices).toEqual({
      spares: {
        currency: "KRW",
        objekts: { "537": 6000 },
        any: { "seoyeon-204z": { price: { min: 6000, max: 6000 } } },
      },
    });
  });

  test("a whole-collection entry prices every held copy, a named entry winning", () => {
    const prices = saleAsksOf(
      [
        entry({ objektId: null, collectionSlug: "lynn-301a", ask: KRW(4000) }),
        entry({ objektId: "7", collectionSlug: "lynn-301a", ask: KRW(5000) }),
      ],
      [copy("7", "lynn-301a"), copy("8", "lynn-301a"), copy("9", "lynn-301a")],
    );
    expect(prices.spares!.objekts).toEqual({ "7": 5000, "8": 4000, "9": 4000 });
    expect(prices.spares!.any["lynn-301a"]).toEqual({ price: { min: 4000, max: 5000 } });
  });

  test("a have list and a sale list with no currency give nothing", () => {
    expect(
      saleAsksOf(
        [
          entry({ listSlug: "doubles", objektId: "537", ask: null }),
          entry({ listSlug: "no-currency", objektId: "537", ask: null }),
        ],
        [copy("537")],
      ),
    ).toEqual({});
  });

  test("a hide-serial list keys no objekt, and ranges over its spare named copies only", () => {
    const quiet = (objektId: string | null, price: number | null) =>
      entry({
        listSlug: "quiet-sale",
        collectionSlug: "chaeyeon-105z",
        hideSerial: true,
        objektId,
        ask: KRW(price),
      });
    const prices = saleAsksOf(
      [quiet("11", 5000), quiet("12", 5000), quiet("13", 8000), quiet("14", 9000)],
      [
        copy("11", "chaeyeon-105z"),
        copy("12", "chaeyeon-105z"),
        copy("13", "chaeyeon-105z"),
        copy("14", "chaeyeon-105z", false),
        copy("15", "chaeyeon-105z"),
      ],
    );
    expect(prices["quiet-sale"]).toEqual({
      currency: "KRW",
      objekts: {},
      any: { "chaeyeon-105z": { price: { min: 5000, max: 8000 } } },
    });
  });

  test("nothing under a hide-serial list names a copy, whatever its entries hold", () => {
    const ids = ["101", "102", "103"];
    const prices = saleAsksOf(
      [
        ...ids.map((id, i) =>
          entry({
            listSlug: "quiet-sale",
            hideSerial: true,
            objektId: id,
            ask: KRW(1000 * (i + 1)),
          }),
        ),
        entry({ listSlug: "quiet-sale", hideSerial: true, objektId: null, ask: KRW(500) }),
      ],
      [...ids, "104"].map((id) => copy(id)),
    );
    const sent = JSON.stringify(prices["quiet-sale"]);
    for (const id of [...ids, "104"]) expect(sent).not.toContain(`"${id}"`);
    expect(Object.keys(prices["quiet-sale"]!.objekts)).toEqual([]);
    expect(Object.keys(prices["quiet-sale"]!.any)).toEqual(["seoyeon-204z"]);
  });

  test("a non-spare copy is left out of any but kept in objekts", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "537", ask: KRW(6000) }), entry({ objektId: "221", ask: KRW(3000) })],
      [copy("537"), copy("221", "seoyeon-204z", false)],
    );
    expect(prices.spares!.objekts).toEqual({ "537": 6000, "221": 3000 });
    expect(prices.spares!.any["seoyeon-204z"]).toEqual({ price: { min: 6000, max: 6000 } });
  });

  test("a collection with no spare copy in scope has no any ask", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "221", ask: KRW(3000) })],
      [copy("221", "seoyeon-204z", false)],
    );
    expect(prices.spares!.any).toEqual({});
  });

  test("a whole-collection entry on list A does not widen list B's any", () => {
    const prices = saleAsksOf(
      [
        entry({ listSlug: "bulk", objektId: null, ask: KRW(4000) }),
        entry({ listSlug: "spares", objektId: "537", ask: KRW(6000) }),
      ],
      [copy("537"), copy("812")],
    );
    expect(prices.spares!.any["seoyeon-204z"]).toEqual({ price: { min: 6000, max: 6000 } });
    expect(prices.spares!.objekts).toEqual({ "537": 6000 });
    expect(prices.bulk!.any["seoyeon-204z"]).toEqual({ price: { min: 4000, max: 4000 } });
    expect(prices.bulk!.objekts).toEqual({ "537": 4000, "812": 4000 });
  });

  test("two lists pricing one copy differently each keep their own", () => {
    const prices = saleAsksOf(
      [
        entry({ listSlug: "spares", objektId: "537", ask: KRW(6000) }),
        entry({ listSlug: "bulk", objektId: "537", ask: { ...KRW(5), currency: "MYR" } }),
      ],
      [copy("537")],
    );
    expect(prices.spares!.objekts["537"]).toBe(6000);
    expect(prices.bulk).toEqual({
      currency: "MYR",
      objekts: { "537": 5 },
      any: { "seoyeon-204z": { price: { min: 5, max: 5 } } },
    });
  });

  test("a hide-serial list's named prices beside an unpriced whole entry: a range, unpriced", () => {
    const quiet = (objektId: string | null, price: number | null) =>
      entry({ listSlug: "quiet-sale", hideSerial: true, objektId, ask: KRW(price) });
    const prices = saleAsksOf(
      [quiet("11", 5000), quiet("12", 8000), quiet(null, null)],
      [copy("11"), copy("12"), copy("13")],
    );
    expect(prices["quiet-sale"]).toEqual({
      currency: "KRW",
      objekts: {},
      any: { "seoyeon-204z": { price: { min: 5000, max: 8000 }, unpriced: true } },
    });
  });

  test("a currency typed as an alias stays as typed", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "537", ask: { ...KRW(6000), currency: "WON" } })],
      [copy("537")],
    );
    expect(prices.spares!.currency).toBe("WON");
  });

  test("an entry naming a token of another collection prices nothing", () => {
    const prices = saleAsksOf(
      [entry({ objektId: "537", collectionSlug: "seoyeon-204z", ask: KRW(6000) })],
      [copy("537", "hyerin-301z")],
    );
    expect(prices.spares).toEqual({ currency: "KRW", objekts: {}, any: {} });
  });
});

describe("heldCopies", () => {
  const objekt = (id: string, owner = "0xa", transferable = true) => ({
    id,
    slug: "seoyeon-204z",
    owner,
    transferable,
  });

  test("a copy read both as a token and among the copies is held once", () => {
    expect(
      heldCopies([objekt("1"), objekt("2"), objekt("1")], new Set(["0xa"]), new Set()),
    ).toEqual([
      { id: "1", slug: "seoyeon-204z", spare: true },
      { id: "2", slug: "seoyeon-204z", spare: true },
    ]);
  });

  test("only the partner's addresses; reserved or untransferable copies are not spare", () => {
    expect(
      heldCopies(
        [objekt("1", "0xb"), objekt("2", "0xa", false), objekt("3")],
        new Set(["0xa"]),
        new Set(["3"]),
      ),
    ).toEqual([
      { id: "2", slug: "seoyeon-204z", spare: false },
      { id: "3", slug: "seoyeon-204z", spare: false },
    ]);
  });
});

test("a list holding nothing but sets keeps its currency and shows no price", () => {
  const member = {
    listSlug: "sets-only",
    collectionSlug: "lynn-101z",
    objektId: "1",
    hideSerial: false,
    ask: { price: 7, qyop: false, currency: "KRW" },
  };
  const held = [{ id: "1", slug: "lynn-101z", spare: true }];
  expect(saleAsksOf([], held, [member])).toEqual({
    "sets-only": { currency: "KRW", objekts: {}, any: {} },
  });
  const loose = { ...member, objektId: "2", ask: { ...member.ask, price: 9 } };
  expect(saleAsksOf([loose], [...held, { ...held[0]!, id: "2" }], [member])).toEqual({
    "sets-only": {
      currency: "KRW",
      objekts: { "2": 9 },
      any: { "lynn-101z": { price: { min: 9, max: 9 } } },
    },
  });
});
