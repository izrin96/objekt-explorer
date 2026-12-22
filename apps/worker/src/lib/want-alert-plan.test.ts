import { describe, expect, test } from "bun:test";

import type { AlertReason, AlertType } from "@repo/api/schemas/notification";

import type { Alert } from "./want-alert-match";
import { groupAlerts, planAlerts, type StoredRow } from "./want-alert-plan";

const now = new Date("2026-12-22T12:00:00Z");

const alert = (
  userId: string,
  listId: number,
  slug: string,
  reason?: AlertReason,
  type: AlertType = "want_match",
): Alert => ({
  type,
  userId,
  list: { id: listId, slug: `l${listId}`, name: `List ${listId}` },
  key: { wantListId: listId, sourceListId: 99, collectionSlug: slug },
  match: {
    collectionSlug: slug,
    partnerName: "P",
    sourceListSlug: "s",
    ...(reason ? { reason } : {}),
  },
  postId: 7,
});

const row = (id: number, alertedAt: string, readAt: string | null, count = 3): StoredRow => ({
  id,
  alertedAt,
  readAt,
  payload: {
    list: { id: 1, slug: "l1", name: "Old name" },
    count,
    latest: [{ collectionSlug: "old", partnerName: "Q", sourceListSlug: "s" }],
    post: 7,
  },
});
const readToday = (id: number) => row(id, "2026-12-22 09:00:00+00", "2026-12-22 10:00:00+00");
const unread = (id: number, day: string) => row(id, `2026-12-${day} 09:00:00+00`, null);

const plan = (alerts: Alert[], stored: Record<string, StoredRow[]> = {}) =>
  planAlerts(groupAlerts(alerts), new Map(Object.entries(stored)), now);

describe("groupAlerts", () => {
  test("one group per list and type, its matches in the order they came", () => {
    const groups = groupAlerts([
      alert("mina", 1, "b"),
      alert("mina", 2, "c"),
      alert("mina", 1, "a"),
      alert("mina", 1, "d", undefined, "have_wanted"),
    ]);
    expect(groups.map((g) => [g.prefix, g.matches.map((m) => m.collectionSlug)])).toEqual([
      ["want_match:1:", ["b", "a"]],
      ["want_match:2:", ["c"]],
      ["have_wanted:1:", ["d"]],
    ]);
  });
});

describe("planAlerts", () => {
  test("a list with no alert gets one row, keyed by the day", () => {
    const { added, updated, notified, steps } = plan([
      alert("mina", 1, "a"),
      alert("mina", 1, "b"),
    ]);
    expect(added).toMatchObject([
      {
        userId: "mina",
        type: "want_match",
        groupKey: "want_match:1:2026-12-22",
        payload: { count: 2 },
      },
    ]);
    expect(updated).toEqual([]);
    expect(notified).toEqual(["mina"]);
    expect(steps).toEqual({ new: 1, join: 0, return: 0, quiet: 0 });
  });

  test("the newest unread alert takes the match and the older ones are marked read", () => {
    const rows = [unread(3, "21"), unread(2, "20"), unread(1, "19")];
    const { added, updated, read, notified } = plan([alert("mina", 1, "a")], {
      "want_match:1:": rows,
    });
    expect(added).toEqual([]);
    expect(updated).toMatchObject([{ id: 3, quiet: false, payload: { count: 4 } }]);
    expect(read).toEqual([2, 1]);
    expect(notified).toEqual(["mina"]);
  });

  test("a quiet match updates the row and tells no one; a Can swap match tells them", () => {
    const stored = { "want_match:1:": [readToday(5)] };
    const quiet = plan([alert("mina", 1, "a", "sale")], stored);
    expect(quiet.updated).toMatchObject([{ id: 5, quiet: true, payload: { sinceRead: 1 } }]);
    expect(quiet.notified).toEqual([]);

    const back = plan([alert("mina", 1, "a", "swap")], stored);
    expect(back.updated).toMatchObject([{ id: 5, quiet: false, payload: { match: "mutual" } }]);
    expect(back.notified).toEqual(["mina"]);
  });

  test("a person is told once for several lists, and each list counts one step", () => {
    const { notified, steps } = plan(
      [
        alert("mina", 1, "a"),
        alert("mina", 2, "a"),
        alert("mina", 3, "a", "swap"),
        alert("rin", 4, "a"),
      ],
      {
        "want_match:2:": [unread(2, "22")],
        "want_match:3:": [readToday(3)],
        "want_match:4:": [readToday(4)],
      },
    );
    expect(notified).toEqual(["mina"]);
    expect(steps).toEqual({ new: 1, join: 1, return: 1, quiet: 1 });
  });

  test("a stored payload that does not parse starts the count again", () => {
    const { updated } = plan([alert("mina", 1, "a")], {
      "want_match:1:": [{ ...unread(6, "22"), payload: { broken: true } }],
    });
    expect(updated).toMatchObject([{ id: 6, payload: { count: 1, list: { name: "List 1" } } }]);
  });
});
