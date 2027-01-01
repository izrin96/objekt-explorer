import { describe, expect, test } from "bun:test";

import { copyDoneText, copyPreviewText } from "./copy-text";

const none = { carried: 0, leftOut: 0, skipped: 0, rules: 0, unit: "collections" as const };

describe("copyPreviewText", () => {
  test("a list of rules only names the rules alone", () => {
    expect(copyPreviewText({ ...none, rules: 1 })).toBe("Adds 1 rule");
  });

  test("copies, with what is left out and already there", () => {
    expect(copyPreviewText({ ...none, unit: "copies", carried: 12, leftOut: 3, skipped: 1 })).toBe(
      "Adds 12 copies · Leaves out 3 · Already there 1",
    );
  });

  test("collections and rules together", () => {
    expect(copyPreviewText({ ...none, carried: 1, rules: 2 })).toBe("Adds 1 collection, 2 rules");
  });

  test("says when nothing would be added", () => {
    expect(copyPreviewText({ ...none, skipped: 4 })).toBe("Nothing to add · Already there 4");
  });

  test("without a count of rules, claims nothing about collections", () => {
    expect(copyPreviewText({ ...none, rules: undefined })).toBe("");
    expect(copyPreviewText({ ...none, rules: undefined, skipped: 4 })).toBe("Already there 4");
    expect(copyPreviewText({ ...none, rules: undefined, unit: "copies" })).toBe("Nothing to add");
  });
});

describe("copyDoneText", () => {
  test("counts the same way", () => {
    expect(copyDoneText({ ...none, rules: 1, leftOut: 2 })).toBe(
      "Copied. Added: 1 rule · Left out: 2",
    );
    expect(copyDoneText({ ...none, skipped: 1 })).toBe("Copied. Nothing added · Already there: 1");
    expect(copyDoneText({ ...none, rules: undefined })).toBe("Copied");
  });
});
