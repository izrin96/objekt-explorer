import { describe, expect, test } from "bun:test";

import { varyNamesAcceptEncoding } from "./vary";

describe("varyNamesAcceptEncoding", () => {
  test("is true for the field in any case, alone or in a list", () => {
    expect(varyNamesAcceptEncoding("Accept-Encoding")).toBe(true);
    expect(varyNamesAcceptEncoding("ACCEPT-ENCODING")).toBe(true);
    expect(varyNamesAcceptEncoding("Cookie, accept-encoding")).toBe(true);
  });

  test("is true for *, which already varies on everything", () => {
    expect(varyNamesAcceptEncoding("*")).toBe(true);
  });

  test("is false for no Vary, other fields, and a longer name that contains it", () => {
    expect(varyNamesAcceptEncoding(null)).toBe(false);
    expect(varyNamesAcceptEncoding("Cookie")).toBe(false);
    expect(varyNamesAcceptEncoding("X-Accept-Encoding")).toBe(false);
  });
});
