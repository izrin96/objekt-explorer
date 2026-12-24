import { describe, expect, test } from "bun:test";

import { connectSearchSchema } from "./connect-search";

const fromOf = (from: unknown) => connectSearchSchema.parse({ from }).from;

describe("connectSearchSchema", () => {
  test("keeps a path on this site", () => {
    expect(fromOf("/trade/@rin.trades?type=wts")).toBe("/trade/@rin.trades?type=wts");
  });

  test("drops another site, //host and a control character", () => {
    for (const from of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "/trade\u007f",
    ]) {
      const parsed = connectSearchSchema.parse({ from });
      // the key stays, so the router overrides the raw value with it
      expect(parsed).toHaveProperty("from", undefined);
    }
  });

  test("opens without a way back", () => {
    expect(fromOf(undefined)).toBeUndefined();
  });
});
