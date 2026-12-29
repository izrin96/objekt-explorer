import { describe, expect, test } from "bun:test";

import { endedRows, keptRow, type OffRow, rowNumbered } from "./kept-row";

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
    const rows = [row(5, ["h1"], "Fives", false), row(9, ["w1"], "Nines", true)];
    expect(keptRow(rows, picks({ have: "h1", want: "w1" }), true, false)?.number).toBe(5);
  });

  test("a lead in no row takes the row its want list leads", () => {
    const rows = [row(9, ["w1"], "Nines")];
    expect(keptRow(rows, picks({ have: "own", want: "w1" }), true, false)?.number).toBe(9);
  });

  test("a lead still paired in a post on Trade lands there, not on its want list's row", () => {
    const rows = [row(9, ["w1"], "Nines")];
    expect(keptRow(rows, picks({ have: "h1", want: "w1" }), true, true)).toBeNull();
  });

  test("a sale lead outranks a have", () => {
    const rows = [row(3, ["h1"]), row(4, ["s1"])];
    expect(keptRow(rows, picks({ have: "h1", sale: "s1" }), true, false)?.number).toBe(4);
  });

  test("a want taken out of another row's pair is a new row", () => {
    const rows = [row(7, ["h1", "w1"], "Sevens")];
    expect(keptRow(rows, picks({ have: "own", want: "w1" }), true, false)).toBeNull();
  });

  test("a want posted alone lands on its pair's row only while the pair is kept", () => {
    const rows = [row(7, ["h1", "w1"], "Sevens")];
    expect(keptRow(rows, picks({ want: "w1" }), true, false)?.number).toBe(7);
    expect(keptRow(rows, picks({ want: "w1" }), false, false)).toBeNull();
  });

  test("no picks, no row", () => {
    expect(keptRow([row(1, ["h1"])], picks({}), true, false)).toBeNull();
  });
});

describe("endedRows", () => {
  const numbers = (rows: OffRow[]) => rows.map((entry) => entry.number);
  const nine = row(9, ["h9", "w9"], "Nines");

  test("Post again following a list that leads another post off Trade ends that post", () => {
    const rows = [row(7, ["w1"]), nine];
    expect(numbers(endedRows(rows, picks({ have: "h9", want: "w1" }), true, 7))).toEqual([9]);
  });

  test("a new post on two lists that each lead one ends the one it doesn't land on", () => {
    const rows = [row(5, ["h1"]), row(8, ["w1"])];
    expect(numbers(endedRows(rows, picks({ have: "h1", want: "w1" }), true, 5))).toEqual([8]);
  });

  test("a new post landing on a post on Trade ends the one its want list leads", () => {
    const rows = [row(8, ["w1"])];
    expect(numbers(endedRows(rows, picks({ have: "h1", want: "w1" }), true, null))).toEqual([8]);
  });

  test("a want list taken out of another post's pair leaves that post its lead", () => {
    expect(endedRows([nine], picks({ have: "own", want: "w9" }), true, null)).toEqual([]);
  });

  test("a want list posted alone brings its pair's post, on a Buy post it does not", () => {
    expect(numbers(endedRows([nine], picks({ want: "w9" }), true, 7))).toEqual([9]);
    expect(endedRows([nine], picks({ want: "w9" }), false, 7)).toEqual([]);
  });
});

describe("rowNumbered", () => {
  const seven = row(7, ["h1", "w1"], "Sevens", false);
  const posted = {
    number: 7,
    name: "Sevens",
    openToOffers: false,
    lists: [{ slug: "h1" }, { slug: "w1" }],
  };

  test("the post off Trade by its number, whatever another row leads", () => {
    expect(rowNumbered(7, [row(5, ["h1"], "Fives"), seven], [])).toEqual({
      row: seven,
      onTrade: false,
    });
  });

  test("a post another tab put back on Trade is found among the posts", () => {
    expect(rowNumbered(7, [row(5, ["spares"])], [{ ...posted, number: 6 }, posted])).toEqual({
      row: seven,
      onTrade: true,
    });
  });

  test("a sale and a want list that show as two posts are one", () => {
    const parts = [
      { ...posted, lists: [{ slug: "s1" }] },
      { ...posted, lists: [{ slug: "w1" }] },
    ];
    expect(rowNumbered(7, [], parts)?.row.slugs).toEqual(["s1", "w1"]);
  });

  test("a deleted post is none", () => {
    expect(rowNumbered(7, [], [])).toBeNull();
  });
});
