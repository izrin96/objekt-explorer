import { describe, expect, test } from "bun:test";

import { type AlertMatch, alertPayloadSchema } from "../schemas/notification";
import { alertStep, groupKey, groupPrefix, mergePayload, onePost } from "./notification-group";

const list = { id: 7, slug: "abc123def", name: "Binary hunt" };
const match = (n: number, reason?: AlertMatch["reason"]): AlertMatch => ({
  collectionSlug: `seoyeon-${n}`,
  partnerName: `seller${n}`,
  sourceListSlug: `list${n}`,
  ...(reason ? { reason } : {}),
});
const swap = (n: number) => match(n, "swap");

describe("groupKey", () => {
  test("uses the UTC day", () => {
    expect(groupKey("want_match", 7, new Date("2026-10-06T23:59:59-05:00"))).toBe(
      "want_match:7:2026-10-07",
    );
    expect(groupKey("have_wanted", 12, new Date("2026-10-06T00:00:00Z"))).toBe(
      "have_wanted:12:2026-10-06",
    );
  });

  test("starts with the list's prefix on every day, and no other list's", () => {
    const key = groupKey("want_match", 7, new Date("2026-10-06T12:00:00Z"));
    expect(key.startsWith(groupPrefix("want_match", 7))).toBe(true);
    expect(key.slice(0, -10)).toBe(groupPrefix("want_match", 7));
    expect(key.startsWith(groupPrefix("want_match", 70))).toBe(false);
  });
});

describe("onePost", () => {
  test("is the id when every id is the same", () => {
    expect(onePost([4])).toBe(4);
    expect(onePost([4, 4])).toBe(4);
  });

  test("is null for two posts, a null id or an empty batch", () => {
    expect(onePost([4, 5])).toBeNull();
    expect(onePost([4, null])).toBeNull();
    expect(onePost([null, null])).toBeNull();
    expect(onePost([])).toBeNull();
  });
});

describe("alertStep", () => {
  const now = new Date("2026-12-22T11:00:00Z");
  const row = (id: number, alertedAt: string, readAt: string | null = null) => ({
    id,
    alertedAt,
    readAt,
  });

  test("a list with no alert, or none from today, gets a new one", () => {
    expect(alertStep([], [match(1)], now)).toEqual({ kind: "new" });
    const read = row(1, "2026-12-21 23:59:59+00", "2026-12-21 23:59:59+00");
    expect(alertStep([read], [match(1)], now)).toEqual({ kind: "new" });
    expect(alertStep([read], [swap(1)], now)).toEqual({ kind: "new" });
  });

  test("an unread one takes the matches, from whatever day it is", () => {
    const old = row(1, "2026-12-02 08:00:00+00");
    expect(alertStep([old], [match(1)], now)).toEqual({ kind: "join", row: old, alsoUnread: [] });
    expect(alertStep([old], [swap(1)], now)).toEqual({ kind: "join", row: old, alsoUnread: [] });
  });

  test("of several unread ones the newest takes them, over a newer read one", () => {
    const rows = [
      row(4, "2026-12-22 10:00:00+00", "2026-12-22 10:30:00+00"),
      row(3, "2026-12-22 09:00:00+00"),
      row(2, "2026-12-21 09:00:00+00"),
      row(1, "2026-12-20 09:00:00+00"),
    ];
    expect(alertStep(rows, [match(1)], now)).toEqual({
      kind: "join",
      row: rows[1]!,
      alsoUnread: [rows[2]!, rows[3]!],
    });
  });

  test("one read today stays read, unless a match is Can swap", () => {
    const read = row(1, "2026-12-22 09:00:00+00", "2026-12-22 10:00:00+00");
    expect(alertStep([read], [match(1), match(2, "sale")], now)).toEqual({
      kind: "quiet",
      row: read,
    });
    expect(alertStep([read], [match(1), swap(2), match(3)], now)).toEqual({
      kind: "return",
      row: read,
    });
  });

  test("the newest of several read today is the one that changes", () => {
    const rows = [
      row(2, "2026-12-22 09:00:00+00", "2026-12-22 10:00:00+00"),
      row(1, "2026-12-22 03:00:00+00", "2026-12-22 04:00:00+00"),
    ];
    expect(alertStep(rows, [match(1)], now)).toEqual({ kind: "quiet", row: rows[0]! });
  });

  test("last updated yesterday and read today is not an alert today", () => {
    const read = row(1, "2026-12-21 20:00:00+00", "2026-12-22 10:00:00+00");
    expect(alertStep([read], [match(1)], now)).toEqual({ kind: "new" });
  });

  test("the day turns at midnight UTC, whatever offset the time is written in", () => {
    const read = row(1, "2026-12-23 07:00:00+09", "2026-12-22 22:00:00+00");
    expect(alertStep([read], [match(1)], new Date("2026-12-22T23:00:00Z")).kind).toBe("quiet");
    expect(alertStep([read], [match(1)], new Date("2026-12-23T01:00:00Z")).kind).toBe("new");
  });
});

describe("mergePayload", () => {
  test("starts a new payload", () => {
    expect(mergePayload(null, list, [match(1)], null)).toEqual({
      list,
      count: 1,
      latest: [match(1)],
      match: "any",
      post: null,
    });
  });

  test("increments the count and keeps the newest three", () => {
    const first = mergePayload(null, list, [match(2), match(1)], 5);
    const merged = mergePayload(first, list, [match(4), match(3)], 5);
    expect(merged.count).toBe(4);
    expect(merged.latest).toEqual([match(4), match(3), match(2)]);
  });

  test("a Can swap match leads through later ones, and so does its link", () => {
    let merged = mergePayload(null, list, [swap(1)], 5);
    for (const n of [2, 3, 4, 5]) merged = mergePayload(merged, list, [match(n)], 5);
    expect(merged.count).toBe(5);
    expect(merged.latest).toEqual([swap(1), match(5), match(4)]);
    expect(merged.match).toBe("mutual");
  });

  test("of two Can swap matches the newest leads, within a batch too", () => {
    const first = mergePayload(null, list, [match(2), swap(1)], 5);
    expect(first.latest).toEqual([swap(1), match(2)]);
    expect(mergePayload(first, list, [match(4), swap(3)], 5).latest).toEqual([
      swap(3),
      swap(1),
      match(4),
    ]);
  });

  test("with no Can swap match the newest leads", () => {
    const first = mergePayload(null, list, [match(1)], 5);
    const merged = mergePayload(first, list, [match(2, "sale")], 5);
    expect(merged.latest).toEqual([match(2, "sale"), match(1)]);
    expect(merged.match).toBe("any");
  });

  describe("quiet", () => {
    const read = mergePayload(null, list, [match(2), swap(1)], 5);

    test("the new matches go in front, and each one is counted", () => {
      const once = mergePayload(read, list, [match(4), match(3)], 5, true);
      expect(once).toMatchObject({ count: 4, sinceRead: 2, match: "any" });
      expect(once.latest).toEqual([match(4), match(3), swap(1)]);
      expect(mergePayload(once, list, [match(5)], 5, true)).toMatchObject({
        count: 5,
        sinceRead: 3,
      });
    });

    test("turning unread again keeps the total and drops the quiet count", () => {
      const quiet = mergePayload(read, list, [match(3)], 5, true);
      const back = mergePayload(quiet, list, [swap(4)], 5);
      expect(back).toMatchObject({ count: 4, match: "mutual" });
      expect(back).not.toHaveProperty("sinceRead");
      expect(back.latest[0]).toEqual(swap(4));
      expect(mergePayload(back, list, [match(5)], 5, true).sinceRead).toBe(1);
    });
  });

  test("a payload from before reasons parses, and merges into one that has them", () => {
    const old: unknown = { list, count: 2, latest: [match(1), match(2)], match: "mutual" };
    const parsed = alertPayloadSchema.parse(old);
    expect(parsed).toEqual({ list, count: 2, latest: [match(1), match(2)], match: "mutual" });
    const merged = mergePayload(parsed, list, [match(3, "sale")], 5);
    expect(alertPayloadSchema.parse(merged)).toEqual(merged);
    expect(merged.latest.map((m) => m.reason)).toEqual(["sale", undefined, undefined]);
    expect(merged.match).toBe("any");
  });

  test("caps a large batch at three", () => {
    const merged = mergePayload(
      null,
      list,
      [1, 2, 3, 4, 5].map((n) => match(n)),
      5,
    );
    expect(merged.count).toBe(5);
    expect(merged.latest).toHaveLength(3);
  });

  test("takes the list's current name", () => {
    const first = mergePayload(null, list, [match(1)], 5);
    const renamed = { ...list, name: "Renamed" };
    expect(mergePayload(first, renamed, [match(2)], 5).list).toEqual(renamed);
  });

  describe("post", () => {
    const first = mergePayload(null, list, [match(1)], 5);

    test("a new notification takes the batch's post", () => {
      expect(first.post).toBe(5);
      expect(mergePayload(null, list, [match(1)], null).post).toBeNull();
    });

    test("the same post stays", () => {
      expect(mergePayload(first, list, [match(2)], 5).post).toBe(5);
    });

    test("another post gives null", () => {
      expect(mergePayload(first, list, [match(2)], 6).post).toBeNull();
      expect(mergePayload(first, list, [match(2)], null).post).toBeNull();
    });

    test("an existing null stays null", () => {
      const none = mergePayload(null, list, [match(1)], null);
      expect(mergePayload(none, list, [match(2)], 5).post).toBeNull();
    });

    test("an existing payload with no post key gives null", () => {
      const old = alertPayloadSchema.parse({ list, count: 1, latest: [match(1)] });
      expect(mergePayload(old, list, [match(2)], 5).post).toBeNull();
    });

    test("a payload with post absent, null and a number parses", () => {
      const base = { list, count: 1, latest: [match(1)] };
      expect(alertPayloadSchema.parse(base)).not.toHaveProperty("post");
      expect(alertPayloadSchema.parse({ ...base, post: null }).post).toBeNull();
      expect(alertPayloadSchema.parse({ ...base, post: 9 }).post).toBe(9);
    });
  });
});
