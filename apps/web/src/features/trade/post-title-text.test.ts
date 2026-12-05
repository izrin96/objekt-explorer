import { expect, test } from "bun:test";

import { postTitleText } from "./post-title-text";

test("an unnamed post reads its label", () => {
  expect(postTitleText({ name: null, number: 4 })).toBe("#P-004");
});

test("a named post reads its name, then its label", () => {
  expect(postTitleText({ name: "Spare SeoYeons", number: 4 })).toBe("Spare SeoYeons #P-004");
});
