import { describe, expect, test } from "bun:test";

import { holdsNothing, offerRuleStateOf, wantsOf } from "./offer-rule-state";

const swapPost = { takesSwaps: true, wants: "empty", stored: true, changed: null } as const;
const state = (extra: Partial<Parameters<typeof offerRuleStateOf>[0]> = {}) =>
  offerRuleStateOf({ ...swapPost, ...extra });

describe("offerRuleStateOf", () => {
  test("a new Swap post with nothing on Wants has no Remove", () => {
    expect(state()).toEqual({ open: true, remove: "none", standing: null, holdsPost: false });
  });

  test("Wants filled gives Remove", () => {
    expect(state({ wants: "held" }).remove).toBe("shown");
  });

  test("Wants emptied after a removal shows the item again and sends no removal", () => {
    expect(state({ wants: "held", changed: false })).toEqual({
      open: false,
      remove: "none",
      standing: false,
      holdsPost: false,
    });
    expect(state({ changed: false })).toEqual({
      open: true,
      remove: "none",
      standing: null,
      holdsPost: false,
    });
  });

  test("swaps turned on after a removal on Sell drops it", () => {
    expect(state({ takesSwaps: false, changed: false }).standing).toBe(false);
    expect(state({ changed: false })).toMatchObject({ open: true, remove: "none" });
  });

  test("a stored closed post stays closed, and saving sends nothing", () => {
    expect(state({ stored: false })).toEqual({
      open: false,
      remove: "none",
      standing: null,
      holdsPost: false,
    });
  });

  test("Add on a stored closed post with nothing on Wants is sent", () => {
    expect(state({ stored: false, changed: true })).toEqual({
      open: true,
      remove: "none",
      standing: true,
      holdsPost: false,
    });
  });

  test("while Wants is unread, Remove is disabled", () => {
    expect(state({ wants: "unread" })).toEqual({
      open: true,
      remove: "disabled",
      standing: null,
      holdsPost: false,
    });
  });

  test("a removal waiting on unread Wants holds Post", () => {
    expect(state({ wants: "unread", changed: false })).toEqual({
      open: false,
      remove: "none",
      standing: false,
      holdsPost: true,
    });
  });

  test("a Sell post without swaps can be closed with no Wants", () => {
    expect(state({ takesSwaps: false }).remove).toBe("shown");
    expect(state({ takesSwaps: false, changed: false })).toEqual({
      open: false,
      remove: "none",
      standing: false,
      holdsPost: false,
    });
  });

  test("a removal applies again once Wants fills", () => {
    expect(state({ changed: false }).standing).toBeNull();
    expect(state({ wants: "held", changed: false }).standing).toBe(false);
  });
});

describe("wantsOf", () => {
  test("no want list is empty", () => {
    expect(wantsOf(null, undefined, undefined)).toBe("empty");
  });

  test("an objekt or a rule is enough, even before the other read", () => {
    expect(wantsOf("wants", 1, undefined)).toBe("held");
    expect(wantsOf("wants", undefined, 1)).toBe("held");
  });

  test("empty takes both reads", () => {
    expect(wantsOf("wants", 0, undefined)).toBe("unread");
    expect(wantsOf("wants", undefined, 0)).toBe("unread");
    expect(wantsOf("wants", 0, 0)).toBe("empty");
  });
});

describe("holdsNothing", () => {
  test("every side read and empty", () => {
    expect(holdsNothing(["empty"])).toBe(true);
    expect(holdsNothing(["empty", "empty"])).toBe(true);
  });

  test("one side holding something is enough", () => {
    expect(holdsNothing(["held", "empty"])).toBe(false);
  });

  test("not while a side is unread, not before a side exists", () => {
    expect(holdsNothing(["unread", "empty"])).toBe(false);
    expect(holdsNothing([])).toBe(false);
  });
});
