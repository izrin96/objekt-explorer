import { describe, expect, test } from "bun:test";

import { keptRow, nameToSend, type OffRow, shownRow } from "./kept-row";

const row = (number: number, slugs: string[], name: string | null = null, open = true): OffRow => ({
  number,
  name,
  openToOffers: open,
  slugs,
});
const picks = (over: Partial<Record<"have" | "sale" | "want", string | null>>) => ({
  have: null,
  sale: null,
  want: null,
  ...over,
});

describe("keptRow", () => {
  test("the lead's row wins over the want list's", () => {
    // two followed lists from two off-Trade posts
    const rows = [row(5, ["h1"], "Fives", false), row(9, ["w1"], "Nines", true)];
    expect(keptRow(rows, picks({ have: "h1", want: "w1" }), true)?.number).toBe(5);
  });

  test("a lead in no row takes the row its want list leads", () => {
    const rows = [row(9, ["w1"], "Nines")];
    expect(keptRow(rows, picks({ have: "own", want: "w1" }), true)?.number).toBe(9);
  });

  test("a sale lead outranks a have", () => {
    const rows = [row(3, ["h1"]), row(4, ["s1"])];
    expect(keptRow(rows, picks({ have: "h1", sale: "s1" }), true)?.number).toBe(4);
  });

  test("a want taken out of another row's pair is a new row", () => {
    const rows = [row(7, ["h1", "w1"], "Sevens")];
    expect(keptRow(rows, picks({ have: "own", want: "w1" }), true)).toBeNull();
  });

  test("a want posted alone lands on its pair's row only while the pair is kept", () => {
    const rows = [row(7, ["h1", "w1"], "Sevens")];
    expect(keptRow(rows, picks({ want: "w1" }), true)?.number).toBe(7);
    expect(keptRow(rows, picks({ want: "w1" }), false)).toBeNull();
  });

  test("no picks, no row", () => {
    expect(keptRow([row(1, ["h1"])], picks({}), true)).toBeNull();
  });
});

describe("shownRow and nameToSend", () => {
  const held = row(7, ["h1", "w1"], "Sevens");

  test("Continue then Follow: the kept row's name shows and nothing is sent", () => {
    // Post again of row 7 with its have replaced by a followed list leading row 5
    const rows = [held, row(5, ["spares"], "Fives")];
    const shown = shownRow(rows, picks({ have: "spares", want: "w1" }), true, held);
    expect(shown?.row.name).toBe("Fives");
    expect(nameToSend(null, shown, false)).toBeUndefined();
  });

  test("the followed side replaced, the held row still standing: the new row starts unnamed", () => {
    const shown = shownRow([held], picks({ have: "other", want: "w1" }), true, held);
    expect(shown).toBeNull();
    expect(nameToSend(null, shown, false)).toBeUndefined();
  });

  test("a held row that ended (its side dropped) passes its name to the new row", () => {
    const shown = shownRow([], picks({ want: "w1" }), true, held);
    expect(shown).toEqual({ row: held, send: true });
    expect(nameToSend(null, shown, false)).toBe("Sevens");
  });

  test("an ended unnamed row sends nothing", () => {
    const unnamed = row(7, ["h1", "w1"]);
    expect(nameToSend(null, shownRow([], picks({ want: "w1" }), true, unnamed), false)).toBe(
      undefined,
    );
  });

  test("typed text always goes, trimmed, and an emptied field clears", () => {
    const shown = shownRow([held], picks({ have: "h1", want: "w1" }), true, held);
    expect(nameToSend(" Spares ", shown, false)).toBe("Spares");
    expect(nameToSend("  ", shown, true)).toBeNull();
  });

  test("Edit post sends no untyped name", () => {
    expect(nameToSend(null, { row: held, send: true }, true)).toBeUndefined();
  });
});
