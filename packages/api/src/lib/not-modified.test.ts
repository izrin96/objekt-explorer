import { describe, expect, test } from "bun:test";

import { coversLastModified, ifModifiedSinceMs } from "./not-modified";

describe("ifModifiedSinceMs", () => {
  test("reads a date, and gives 0 for anything else", () => {
    expect(ifModifiedSinceMs("Sun, 08 Nov 2026 11:12:59 GMT")).toBe(
      Date.UTC(2026, 10, 8, 11, 12, 59),
    );
    expect(ifModifiedSinceMs(null)).toBe(0);
    expect(ifModifiedSinceMs("")).toBe(0);
    expect(ifModifiedSinceMs("not a date")).toBe(0);
  });
});

describe("coversLastModified", () => {
  const modified = Date.UTC(2026, 10, 8, 11, 12, 59);

  test("covers a date at or after the last change, and a future one", () => {
    expect(coversLastModified(modified, modified)).toBe(true);
    expect(coversLastModified(modified + 1000, modified)).toBe(true);
    expect(coversLastModified(modified - 1000, modified)).toBe(false);
    expect(coversLastModified(Date.UTC(2100, 0, 1), modified)).toBe(true);
  });

  test("never covers 0 or a date before 1970", () => {
    expect(coversLastModified(0, modified)).toBe(false);
    expect(coversLastModified(-1000, modified)).toBe(false);
  });
});
