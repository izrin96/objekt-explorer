import { describe, expect, test } from "bun:test";

import { isScopeChecked, matchHintOf } from "./empty-hint";

const facts = { mutual: false, narrowed: false, nothingListed: false, typed: false };

describe("isScopeChecked", () => {
  test("follows the artist selection", () => {
    expect(isScopeChecked(true, {})).toBe(true);
    expect(isScopeChecked(false, {})).toBe(false);
  });

  test("a person or a collection read ignores the selection", () => {
    expect(isScopeChecked(true, { person: "rin" })).toBe(false);
    expect(isScopeChecked(true, { slug: "atom01-seoyeon-204z" })).toBe(false);
  });
});

describe("matchHintOf", () => {
  test("says nobody matches or can swap when every artist was checked", () => {
    expect(matchHintOf(facts)).toBe("any");
    expect(matchHintOf({ ...facts, mutual: true })).toBe("mutual");
  });

  test("says only the selected artists were checked under Any and Mutual", () => {
    expect(matchHintOf({ ...facts, narrowed: true })).toBe("scope_checked");
    expect(matchHintOf({ ...facts, narrowed: true, mutual: true })).toBe("scope_checked");
  });

  test("lists with no objekts go first", () => {
    expect(matchHintOf({ ...facts, narrowed: true, nothingListed: true })).toBe("nothing_listed");
    expect(matchHintOf({ ...facts, narrowed: true, nothingListed: true, mutual: true })).toBe(
      "nothing_listed",
    );
    expect(matchHintOf({ ...facts, nothingListed: true })).toBe("nothing_listed");
    expect(matchHintOf({ ...facts, nothingListed: true, mutual: true })).toBe("mutual");
  });

  test("a type keeps its own hint only when the selection was not narrowed", () => {
    expect(matchHintOf({ ...facts, typed: true })).toBe("type");
    expect(matchHintOf({ ...facts, typed: true, narrowed: true })).toBe("scope_checked");
  });
});
