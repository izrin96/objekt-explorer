import { describe, expect, test } from "bun:test";

import { coversLastModified, IF_MODIFIED_SINCE_SKEW_MS, ifModifiedSinceMs } from "./not-modified";

describe("ifModifiedSinceMs", () => {
  const now = Date.UTC(2026, 10, 8, 11, 13, 0);

  test("reads a date, and gives 0 for anything else", () => {
    expect(ifModifiedSinceMs("Sun, 08 Nov 2026 11:12:59 GMT", now)).toBe(
      Date.UTC(2026, 10, 8, 11, 12, 59),
    );
    expect(ifModifiedSinceMs(null, now)).toBe(0);
    expect(ifModifiedSinceMs("", now)).toBe(0);
    expect(ifModifiedSinceMs("not a date", now)).toBe(0);
  });

  test("keeps a date of now and one second ago", () => {
    expect(ifModifiedSinceMs("Sun, 08 Nov 2026 11:13:00 GMT", now)).toBe(now);
    expect(ifModifiedSinceMs("Sun, 08 Nov 2026 11:12:59 GMT", now)).toBe(now - 1000);
  });

  test("allows the skew margin and no more; a later date counts as no header", () => {
    const edge = new Date(now + IF_MODIFIED_SINCE_SKEW_MS).toUTCString();
    const past = new Date(now + IF_MODIFIED_SINCE_SKEW_MS + 1000).toUTCString();
    expect(ifModifiedSinceMs(edge, now)).toBe(now + IF_MODIFIED_SINCE_SKEW_MS);
    expect(ifModifiedSinceMs(past, now)).toBe(0);
    expect(ifModifiedSinceMs("Thu, 01 Jan 2099 00:00:00 GMT", now)).toBe(0);
  });
});

describe("coversLastModified", () => {
  const modified = Date.UTC(2026, 10, 8, 11, 12, 59);

  test("covers a date at or after the last change", () => {
    expect(coversLastModified(modified, modified)).toBe(true);
    expect(coversLastModified(modified + 1000, modified)).toBe(true);
    expect(coversLastModified(modified - 1000, modified)).toBe(false);
  });

  test("never covers 0 or a date before 1970", () => {
    expect(coversLastModified(0, modified)).toBe(false);
    expect(coversLastModified(-1000, modified)).toBe(false);
  });
});
