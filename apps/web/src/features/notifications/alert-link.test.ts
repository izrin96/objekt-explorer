import { describe, expect, test } from "bun:test";

import type { AlertPayload } from "@repo/api/schemas/notification";

import { alertLink } from "./alert-link";

const payload = (match?: AlertPayload["match"]): AlertPayload => ({
  list: { id: 1, slug: "binary-hunt", name: "Binary hunt" },
  count: 1,
  latest: [],
  ...(match ? { match } : {}),
});

describe("alertLink", () => {
  test("opens the post when its page resolved", () => {
    expect(
      alertLink({ payload: payload("mutual"), postPage: { handle: "rin.trades", slug: "abc" } }),
    ).toEqual({
      to: "/trade/@{$handle}/$slug",
      params: { handle: "rin.trades", slug: "abc" },
    });
  });

  test("opens For you in the stored match mode otherwise", () => {
    expect(alertLink({ payload: payload("mutual") })).toEqual({
      to: "/trade/for-you",
      search: { match: "mutual", list: "binary-hunt" },
    });
    expect(alertLink({ payload: payload("any") })).toEqual({
      to: "/trade/for-you",
      search: { match: "any", list: "binary-hunt" },
    });
  });

  test("a payload with no match opens For you in any", () => {
    expect(alertLink({ payload: payload() })).toEqual({
      to: "/trade/for-you",
      search: { match: "any", list: "binary-hunt" },
    });
  });
});
