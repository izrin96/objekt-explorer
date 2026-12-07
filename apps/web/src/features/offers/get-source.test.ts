import { describe, expect, test } from "bun:test";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import { addLabel, pickerDescription, sourceOf } from "./get-source";

describe("sourceOf", () => {
  test("only partnerLists === false is no source", () => {
    expect(sourceOf({})).toBe("lists");
    expect(sourceOf({ partnerLists: true })).toBe("lists");
    expect(sourceOf({ partnerLists: false })).toBe("none");
  });
});

describe("addLabel", () => {
  test("give side ignores the source", () => {
    check(addLabel("give", undefined, "Ann")).toBe(m.offer_add_mine());
    check(addLabel("give", "lists", "Ann")).toBe(m.offer_add_mine());
  });

  test("get is pending while the source is unknown", () => {
    check(addLabel("get", undefined, "Ann")).toBe(m.offer_add_theirs_pending({ name: "Ann" }));
  });

  test("get names the post the offer is on, else the partner", () => {
    check(addLabel("get", "lists", "Ann", "doubles")).toBe(
      m.offer_add_from_post({ post: "doubles" }),
    );
    check(addLabel("get", "lists", "Ann")).toBe(m.offer_add_theirs({ name: "Ann" }));
  });
});

describe("pickerDescription", () => {
  test("give and get", () => {
    check(pickerDescription("give", "Ann")).toBe(m.offer_picker_mine_desc());
    check(pickerDescription("get", "Ann")).toBe(m.offer_picker_theirs_desc({ name: "Ann" }));
  });
});
