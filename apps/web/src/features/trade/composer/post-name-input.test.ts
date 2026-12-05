import { describe, expect, test } from "bun:test";

import { clipPostName, pastePostName } from "./post-name-input";

const smile = "\u{1F600}";

describe("clipPostName", () => {
  test("keeps a name within the limit as typed", () => {
    expect(clipPostName("Spare SeoYeons")).toBe("Spare SeoYeons");
    expect(clipPostName(smile.repeat(60))).toBe(smile.repeat(60));
  });

  test("cuts at 60 characters, never through an emoji", () => {
    expect(clipPostName("a".repeat(61))).toBe("a".repeat(60));
    expect(clipPostName(smile.repeat(61))).toBe(smile.repeat(60));
  });
});

describe("pastePostName", () => {
  test("turns line breaks into spaces", () => {
    expect(pastePostName("", 0, 0, "Spare\r\nSeoYeons")).toEqual({
      value: "Spare SeoYeons",
      caret: 14,
    });
  });

  test("replaces the selection", () => {
    expect(pastePostName("Spare Xinyus", 6, 12, "SeoYeons")).toEqual({
      value: "Spare SeoYeons",
      caret: 14,
    });
  });

  test("cuts the pasted text to fit, keeping what follows the caret", () => {
    const pasted = pastePostName(" Spares", 0, 0, "a".repeat(60));
    expect(pasted.value).toBe(`${"a".repeat(53)} Spares`);
    expect(pasted.caret).toBe(53);
  });

  test("never leaves half an emoji", () => {
    const pasted = pastePostName("a", 1, 1, `${smile.repeat(60)}\n`);
    expect(pasted.value).toBe(`a${smile.repeat(59)}`);
  });
});
