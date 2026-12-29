import { describe, expect, test } from "bun:test";

import {
  type Ask,
  cardTerms,
  planVersionAdds,
  planVersionPrices,
  sideAsk,
  type VersionBoxes,
  type VersionRow,
} from "./list-version";

const SLUG = "atom01-jiwoo-107z";

const ask = (price: number | null, note: string | null = null): Ask => ({
  price,
  isQyop: false,
  note,
});
const qyop: Ask = { price: null, isQyop: true, note: null };
const none = ask(null);

const row = (id: number, version: VersionRow["version"], terms: Ask = none): VersionRow => ({
  id,
  slug: SLUG,
  version,
  ...terms,
});

const adding = (version: VersionRow["version"], terms: Partial<Ask> = {}) => ({
  slug: SLUG,
  version,
  ...terms,
});

const side = (reprint: boolean, original: boolean, terms: Ask) => ({
  slug: SLUG,
  reprint,
  original,
  ...terms,
});

describe("sideAsk", () => {
  const held = [row(2, null, ask(5, "mint")), row(1, null, ask(12, "old"))];

  test("keeps the note of the newest row when only a price is given", () => {
    expect(sideAsk(held, [{ price: 6 }])).toEqual(ask(6, "mint"));
  });

  test("keeps the price of the newest row when only a note is given", () => {
    expect(sideAsk(held, [{ price: 0, note: " sealed " }])).toEqual(ask(5, "sealed"));
  });

  test("says nothing changes when both are blank", () => {
    expect(sideAsk(held, [{ price: null, isQyop: false, note: "  " }])).toBeNull();
  });

  test("lets quote-your-own-price take the place of a price", () => {
    expect(sideAsk(held, [{ isQyop: true }])).toEqual({ ...qyop, note: "mint" });
  });

  test("lets a price take the place of quote-your-own-price", () => {
    expect(sideAsk([row(1, null, qyop)], [{ price: 6 }])).toEqual(ask(6));
  });

  test("takes each part from the last that gives it", () => {
    expect(sideAsk(held, [{ price: 7, note: "a" }, { price: 8 }, {}])).toEqual(ask(8, "a"));
  });
});

describe("planVersionAdds", () => {
  const plan = (held: VersionRow[], adds: ReturnType<typeof adding>[], skipDups = false) =>
    planVersionAdds(held, adds, { skipDups });

  test("gives every copy of the version the new ask", () => {
    expect(plan([row(1, "reprint", ask(5))], [adding("reprint", { price: 6 })])).toEqual({
      add: [{ slug: SLUG, version: "reprint", ...ask(6) }],
      asks: [side(true, false, ask(6))],
      skipped: 0,
    });
  });

  test("copies the newest ask and changes no row when nothing is typed", () => {
    const held = [row(1, null, ask(12)), row(2, null, ask(5, "mint"))];
    expect(plan(held, [adding(null)])).toEqual({
      add: [{ slug: SLUG, version: null, ...ask(5, "mint") }],
      asks: [],
      skipped: 0,
    });
  });

  test("makes copies with no version Original beside a new Original", () => {
    expect(plan([row(1, null, ask(12))], [adding("original", { price: 9 })])).toEqual({
      add: [{ slug: SLUG, version: "original", ...ask(9) }],
      asks: [side(false, true, ask(9))],
      skipped: 0,
    });
  });

  test("adds a copy with no version as Original when there is one", () => {
    const { add, asks } = plan([row(1, "original", ask(12))], [adding(null, { price: 9 })]);
    expect(add).toEqual([{ slug: SLUG, version: "original", ...ask(9) }]);
    expect(asks).toEqual([side(false, true, ask(9))]);
  });

  test("leaves copies with no version alone beside a new RS", () => {
    expect(plan([row(1, null, ask(12, "mint"))], [adding("reprint", { price: 5 })])).toEqual({
      add: [{ slug: SLUG, version: "reprint", ...ask(5) }],
      asks: [side(true, false, ask(5))],
      skipped: 0,
    });
  });

  test("settles old rows with two asks into one", () => {
    const held = [row(1, null, ask(12, "Original")), row(2, null, ask(5, "Reprint"))];
    expect(plan(held, [adding(null, { price: 8 })]).asks).toEqual([
      side(false, false, ask(8, "Reprint")),
    ]);
  });

  test("keeps the versions and collections apart", () => {
    const other = { ...adding(null, { price: 3 }), slug: "other" };
    const { asks } = plan(
      [row(1, "original", ask(12)), row(2, "reprint", ask(5))],
      [adding(null, { price: 9 }), adding("reprint", { price: 4 }), other],
    );
    expect(asks).toEqual([
      side(false, true, ask(9)),
      side(true, false, ask(4)),
      { ...side(false, false, ask(3)), slug: "other" },
    ]);
  });

  test("skips an objekt with no version when any copy is there, changing nothing", () => {
    const held = [row(1, "reprint", ask(5))];
    expect(plan(held, [adding(null, { price: 6 })], true)).toEqual({
      add: [],
      asks: [],
      skipped: 1,
    });
  });

  test("skips an RS one only when an RS copy is there", () => {
    const rs = adding("reprint", { price: 6 });
    expect(plan([row(1, "original")], [rs], true).skipped).toBe(0);
    expect(plan([row(1, null)], [rs], true).skipped).toBe(0);
    expect(plan([row(1, "reprint")], [rs], true)).toEqual({ add: [], asks: [], skipped: 1 });
  });

  test("skips an Original when an Original or unversioned copy is there", () => {
    const original = adding("original");
    expect(plan([row(1, "original")], [original], true).skipped).toBe(1);
    expect(plan([row(1, null)], [original], true).skipped).toBe(1);
    expect(plan([row(1, "reprint")], [original], true).skipped).toBe(0);
  });

  test("adds each version once from one selection, in either order", () => {
    for (const adds of [
      [adding(null), adding("reprint"), adding(null)],
      [adding("reprint"), adding(null), adding(null)],
    ]) {
      const { add, skipped } = plan([], adds, true);
      expect(new Set(add.map((entry) => entry.version))).toEqual(new Set([null, "reprint"]));
      expect(add).toHaveLength(2);
      expect(skipped).toBe(1);
    }
  });
});

describe("planVersionPrices", () => {
  const twelve = { price: 12 };
  const five = { price: 5 };
  const plan = (held: VersionRow[], boxes: Partial<VersionBoxes>) =>
    planVersionPrices(held, { original: null, reprint: null, ...boxes });
  const unlabelled = [row(1, null, ask(9)), row(2, null, ask(9))];
  const withRs = [row(1, null, ask(12)), row(2, "reprint", ask(3))];

  test("both filled: unversioned copies become Original and an RS copy is added", () => {
    expect(plan(unlabelled, { original: twelve, reprint: five })).toEqual({
      label: "original",
      add: ["reprint"],
      asks: [side(false, true, ask(12)), side(true, false, ask(5))],
    });
  });

  test("both filled beside an RS copy: nothing is added", () => {
    expect(plan(withRs, { original: twelve, reprint: five })).toEqual({
      label: "original",
      add: [],
      asks: [side(false, true, ask(12)), side(true, false, ask(5))],
    });
  });

  test("only Original filled: unversioned copies become Original", () => {
    expect(plan(unlabelled, { original: twelve })).toEqual({
      label: "original",
      add: [],
      asks: [side(false, true, ask(12))],
    });
  });

  test("only RS filled with no RS copy: unversioned copies become RS", () => {
    expect(plan(unlabelled, { reprint: five })).toEqual({
      label: "reprint",
      add: [],
      asks: [side(true, false, ask(5))],
    });
  });

  test("only RS filled beside an RS copy: unversioned copies lose their ask", () => {
    expect(plan(withRs, { reprint: five })).toEqual({
      label: null,
      add: [],
      asks: [side(false, false, none), side(true, false, ask(5))],
    });
  });

  test("both empty: unversioned copies stay so and lose their ask", () => {
    expect(plan(unlabelled, {})).toEqual({
      label: null,
      add: [],
      asks: [side(false, false, none)],
    });
  });

  test("a filled box with no copy of its version adds one", () => {
    expect(plan([row(1, "reprint", ask(5))], { original: twelve, reprint: five })).toEqual({
      label: null,
      add: ["original"],
      asks: [side(false, true, ask(12)), side(true, false, ask(5))],
    });
    expect(plan([row(1, "original", ask(12))], { original: twelve, reprint: five }).add).toEqual([
      "reprint",
    ]);
  });

  test("an emptied box keeps its copies with no price and no note", () => {
    const held = [row(1, "original", ask(12)), row(2, "reprint", ask(5, "mint"))];
    expect(plan(held, { original: twelve, reprint: { price: 0, note: " " } })).toEqual({
      label: null,
      add: [],
      asks: [side(false, true, ask(12)), side(true, false, none)],
    });
  });

  test("a note or quote-your-own-price alone fills a box", () => {
    const { add, asks } = plan(unlabelled, { original: { note: "mint" }, reprint: qyop });
    expect(add).toEqual(["reprint"]);
    expect(asks).toEqual([side(false, true, ask(null, "mint")), side(true, false, qyop)]);
  });

  test("plans nothing for a collection that has left the list", () => {
    expect(plan([], { original: twelve, reprint: five })).toEqual({
      label: null,
      add: [],
      asks: [],
    });
  });
});

describe("cardTerms", () => {
  type Version = VersionRow["version"];
  const fit = (version: Version, price: number | null, extra = {}) => ({
    version,
    price,
    isQyop: false,
    setId: null as number | null,
    ...extra,
  });
  const line = (version: Version, price: number | null, isQyop = false) => ({
    version,
    price,
    isQyop,
  });

  test("gives Original then RS, each at its newest entry's ask", () => {
    const fits = [fit("reprint", 5), fit("original", 12), fit("reprint", 7)];
    expect(cardTerms(fits).asks).toEqual([line("original", 12), line("reprint", 5)]);
  });

  test("gives one line for RS alone", () => {
    expect(cardTerms([fit("reprint", 5), fit("reprint", 5)]).asks).toEqual([line("reprint", 5)]);
  });

  test("leaves the line of copies with no version unlabelled beside RS", () => {
    const fits = [fit(null, 12), fit("reprint", null, { isQyop: true })];
    expect(cardTerms(fits).asks).toEqual([line(null, 12), line("reprint", null, true)]);
  });

  test("counts copies with no version with Original", () => {
    expect(cardTerms([fit(null, 9), fit("original", 12)]).asks).toEqual([line("original", 9)]);
  });

  test("with no version said, keeps to one price, that of the newest entry", () => {
    const newest = fit(null, 5);
    expect(cardTerms([newest, fit(null, 12)])).toEqual({ newest });
  });

  test("reads no price from an entry in a set", () => {
    const loose = fit(null, 12);
    expect(cardTerms([fit(null, 3, { setId: 1 }), loose])).toEqual({ newest: loose });
    expect(cardTerms([fit(null, 3, { setId: 1 })])).toEqual({ newest: undefined });
  });
});
