import { describe, expect, test } from "bun:test";

import { alertPostKey, alertPostSources, type AlertPostRow } from "./alert-post-pages";

const row = (over: Partial<AlertPostRow>): AlertPostRow => ({
  post_id: 5,
  type: "have",
  partner_id: null,
  user_id: "u1",
  slug: "lead",
  ...over,
});

const BOTH = [
  { type: "want_match", postId: 5 },
  { type: "have_wanted", postId: 5 },
] as const;

describe("alertPostSources", () => {
  test("a swap post serves both alert types", () => {
    const post = row({ partner_id: 9 });
    const sources = alertPostSources(BOTH, [post]);
    expect(sources.get(alertPostKey("want_match", 5))).toBe(post);
    expect(sources.get(alertPostKey("have_wanted", 5))).toBe(post);
  });

  test("with the want side off Trade, only the has-what-you-want alert finds a post", () => {
    const sources = alertPostSources(BOTH, [row({})]);
    expect(sources.get(alertPostKey("want_match", 5))?.slug).toBe("lead");
    expect(sources.has(alertPostKey("have_wanted", 5))).toBe(false);
  });

  test("a row split into two Browse posts gives each alert type its own", () => {
    const sale = row({ type: "sale", slug: "sale" });
    const want = row({ type: "want", slug: "want" });
    const sources = alertPostSources(BOTH, [want, sale]);
    expect(sources.get(alertPostKey("want_match", 5))).toBe(sale);
    expect(sources.get(alertPostKey("have_wanted", 5))).toBe(want);
  });

  test("a want-only post serves no has-what-you-want alert", () => {
    const sources = alertPostSources([BOTH[0]], [row({ type: "want" })]);
    expect(sources.size).toBe(0);
  });

  test("a post the read did not return finds nothing", () => {
    expect(alertPostSources(BOTH, [row({ post_id: 6 })]).size).toBe(0);
  });
});
