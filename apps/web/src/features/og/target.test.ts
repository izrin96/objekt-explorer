import { describe, expect, test } from "bun:test";

import { ogCacheKey, type OgTarget, ogPath, parseOgPath } from "./target";

const roundTrip = (target: OgTarget) =>
  parseOgPath(new URL(ogPath(target), "https://objekt.example").pathname);

describe("a card's path", () => {
  test("names the card", () => {
    expect(ogPath({ kind: "list", slug: "aB3xY9" })).toBe("/og/list/aB3xY9.png");
    expect(ogPath({ kind: "post", handle: "rin.trades", slug: "aB3xY9" })).toBe(
      "/og/post/rin.trades/aB3xY9.png",
    );
  });

  const targets: OgTarget[] = [
    { kind: "page", page: "home" },
    { kind: "profile", nickname: "rin.trades" },
    { kind: "profile", nickname: "rin.png" },
    { kind: "profile", nickname: "모드하우스" },
    { kind: "profile", nickname: "a/b?c#d%20e" },
    { kind: "list", slug: "aB3xY9" },
    { kind: "profile-list", nickname: "트리플.에스", slug: "my list" },
    { kind: "person", handle: "0xabcdef0123456789abcdef0123456789abcdef01" },
    { kind: "post", handle: "rin.trades", slug: "aB3xY9" },
    { kind: "objekt", slug: "atom01-jiwoo-101z" },
  ];
  test.each(targets)("reads back as the same target: %o", (target) => {
    expect(roundTrip(target)).toEqual(target);
  });

  test("one cache key for a person in any case, and one per slug", () => {
    const key = (path: string) => ogCacheKey(parseOgPath(path)!);
    expect(key("/og/profile/Rin.Trades.png")).toBe(key("/og/profile/rin.trades.png"));
    expect(key("/og/person/0xABCDEF.png")).toBe(key("/og/person/0xabcdef.png"));
    expect(key("/og/post/RIN/aB3xY9.png")).toBe(key("/og/post/rin/aB3xY9.png"));
    expect(key("/og/post/rin/aB3xY9.png")).not.toBe(key("/og/post/rin/ab3xy9.png"));
    expect(key("/og/profile-list/RIN/Want.png")).toBe(key("/og/profile-list/rin/Want.png"));
    expect(key("/og/profile-list/rin/Want.png")).not.toBe(key("/og/profile-list/rin/want.png"));
    expect(key("/og/list/aB3xY9.png")).not.toBe(key("/og/list/ab3xy9.png"));
  });

  test.each([
    "/og/",
    "/og/.png",
    "/og/list.png",
    "/og/list/.png",
    "/og/list/a",
    "/og/list/a.jpg",
    "/og/list/a/b.png",
    "/og/list/a%00.png",
    "/og/list/%E0%A4%A.png",
    "/og/post/rin.png",
    "/og/post/rin/a/b.png",
    "/og/post//a.png",
    "/og/page/login.png",
    "/og/account/x.png",
    "/other/list/a.png",
    `/og/list/${"a".repeat(5000)}.png`,
  ])("refuses %s", (path) => {
    expect(parseOgPath(path)).toBeNull();
  });
});
