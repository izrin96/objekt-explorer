import { describe, expect, test } from "bun:test";

import { partiesOwingBoth } from "./both-owe";

describe("partiesOwingBoth", () => {
  test("keeps only the trades that both parties still owe on", () => {
    const owed = [
      { tradeId: 1, userId: "a" },
      { tradeId: 2, userId: "c" },
      { tradeId: 1, userId: "b" },
    ];
    expect([...partiesOwingBoth(owed)]).toEqual([[1, ["a", "b"]]]);
  });

  test("one party owing several objekts is not both", () => {
    const owed = [
      { tradeId: 1, userId: "a" },
      { tradeId: 1, userId: "a" },
    ];
    expect(partiesOwingBoth(owed).size).toBe(0);
  });

  test("nobody owes", () => {
    expect(partiesOwingBoth([]).size).toBe(0);
  });
});
