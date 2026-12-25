import { describe, expect, test } from "bun:test";

import { ungroupText } from "./ungroup-text";

const STAY = "The objekts stay on the list, and people can ask for them one by one.";
const blank = { price: null, asks: null };

describe("ungroupText", () => {
  test("one set", () => {
    expect(ungroupText([blank])).toEqual({
      title: "Ungroup this set?",
      description: STAY,
      confirm: "Ungroup",
    });
  });

  test("many sets are counted, on the button too", () => {
    expect(ungroupText(Array.from({ length: 170 }, () => blank))).toEqual({
      title: "Ungroup 170 sets?",
      description: STAY,
      confirm: "Ungroup 170 sets",
    });
  });

  test("prices go, also when only one set has one, and also a price of 0", () => {
    const lost = `${STAY} Set prices are not kept.`;
    expect(ungroupText([blank, { price: 9, asks: null }]).description).toBe(lost);
    expect(ungroupText([{ price: 0, asks: null }]).description).toBe(lost);
  });

  test("numbers wanted go", () => {
    expect(ungroupText([{ price: null, asks: 4 }, blank]).description).toBe(
      `${STAY} The numbers you want for them are not kept.`,
    );
  });
});
