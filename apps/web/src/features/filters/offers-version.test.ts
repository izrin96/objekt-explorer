import { describe, expect, test } from "bun:test";

import { offersVersion } from "./offers-version";

describe("offersVersion", () => {
  test("is offered when it can do something", () => {
    expect(offersVersion(["idntt"], undefined)).toBe(false);
    expect(offersVersion(["idntt", "artms"], undefined)).toBe(true);
    expect(offersVersion(["tripleS"], undefined)).toBe(true);
    expect(offersVersion([], undefined)).toBe(true);
    expect(offersVersion(["idntt"], "reprint")).toBe(true);
  });
});
