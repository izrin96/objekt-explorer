import { describe, expect, test } from "bun:test";

import { idsOfCard, partlyTickedCards } from "./card-ticks";

const copies = [
  { id: "a1", collectionId: "A" },
  { id: "b1", collectionId: "B" },
  { id: "a2", collectionId: "A" },
];

test("a card's ids are its collection's copies", () => {
  expect(idsOfCard(copies, "A")).toEqual(["a1", "a2"]);
});

describe("partlyTickedCards", () => {
  test("names the ticks of a card that gained a copy or was ticked before Combine", () => {
    expect(partlyTickedCards(copies, new Set(["a1", "b1"]))).toEqual(["a1"]);
  });

  test("leaves whole cards and unticked ones alone", () => {
    expect(partlyTickedCards(copies, new Set(["a1", "a2"]))).toEqual([]);
    expect(partlyTickedCards(copies, new Set())).toEqual([]);
  });

  test("ignores ticks the page doesn't show", () => {
    expect(partlyTickedCards(copies, new Set(["gone"]))).toEqual([]);
  });
});
