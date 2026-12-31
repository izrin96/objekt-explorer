import { describe, expect, test } from "bun:test";

import { postText } from "./post-text";

describe("postText", () => {
  test("one text, whichever list holds it", () => {
    expect(postText(["rs only", null])).toBe("rs only");
    expect(postText([null, "rs only"])).toBe("rs only");
  });

  test("two texts, the leading list's first, a blank line between them", () => {
    expect(postText(["spares", "looking for\nfco"])).toBe("spares\n\nlooking for\nfco");
  });

  test("the same text once, however it is spaced", () => {
    expect(postText(["rs only, no bundles", "rs only,\n no  bundles "])).toBe(
      "rs only, no bundles",
    );
  });

  test("nothing to show", () => {
    expect(postText([null, null])).toBeNull();
    expect(postText(["", " \u200b\n", null])).toBeNull();
  });

  test("cleaned as Trade cleans it", () => {
    expect(postText(["\u202Ers\r\nonly \n\n", null])).toBe("rs\nonly");
  });
});
