import { describe, expect, mock, test } from "bun:test";

import type { AlertMatch } from "@repo/api/schemas/notification";
import { fromAny } from "@total-typescript/shoehorn";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import { PARTNER_TOKEN } from "./headline";
import {
  ACTION_LABEL,
  alertReasonLabel,
  alertText,
  expiryText,
  type ListNotification,
  otherSlugs,
  sanctionText,
  sinceReadLabel,
  updatesLabel,
} from "./row-text";
import type { RowAction } from "./sections";

const objektName = (slug: string) => `name:${slug}`;
const until = (iso: string) => `until ${iso}`;

const match = (collectionSlug: string): AlertMatch => ({
  collectionSlug,
  partnerName: "partner",
  sourceListSlug: "list",
});

const alert = (
  type: ListNotification["type"],
  count: number,
  latest: AlertMatch[] = [match("a")],
): Pick<ListNotification, "type" | "payload"> => ({
  type,
  payload: { list: { id: 1, slug: "mine", name: "Mine" }, count, latest },
});

describe("alertText", () => {
  test("a want match of one is the single message", () => {
    check(alertText(alert("want_match", 1), "P", objektName)).toBe(
      m.notification_want_match_single({ list: "Mine", partner: "P", objekt: "name:a" }),
    );
  });

  test("a want match of several is the multiple message", () => {
    check(alertText(alert("want_match", 2), "P", objektName)).toBe(
      m.notification_want_match_multiple({
        count: 2,
        list: "Mine",
        partner: "P",
        objekt: "name:a",
      }),
    );
  });

  test("a have wanted of one is the single message", () => {
    check(alertText(alert("have_wanted", 1), "P", objektName)).toBe(
      m.notification_have_wanted_single({ list: "Mine", partner: "P", objekt: "name:a" }),
    );
  });

  test("a have wanted of several is the multiple message", () => {
    check(alertText(alert("have_wanted", 2), "P", objektName)).toBe(
      m.notification_have_wanted_multiple({
        count: 2,
        list: "Mine",
        partner: "P",
        objekt: "name:a",
      }),
    );
  });

  test("names the first of the latest matches", () => {
    const notification = alert("want_match", 3, [match("a"), match("b"), match("c")]);
    check(alertText(notification, "P", objektName)).toBe(
      m.notification_want_match_multiple({
        count: 3,
        list: "Mine",
        partner: "P",
        objekt: "name:a",
      }),
    );
  });

  test("several led by a Can swap match say who the user can swap with", () => {
    const swap: AlertMatch = { ...match("a"), reason: "swap" };
    const params = { count: 14, list: "Mine", partner: "P", objekt: "name:a" };
    const latest = [swap, match("b"), match("c")];
    check(alertText(alert("want_match", 14, latest), "P", objektName)).toBe(
      m.notification_want_match_swap(params),
    );
    check(alertText(alert("have_wanted", 14, latest), "P", objektName)).toBe(
      m.notification_have_wanted_swap(params),
    );
  });

  test("one Can swap match keeps the single message, and one behind the lead changes nothing", () => {
    const swap: AlertMatch = { ...match("b"), reason: "swap" };
    check(alertText(alert("want_match", 1, [swap]), "P", objektName)).toBe(
      m.notification_want_match_single({ list: "Mine", partner: "P", objekt: "name:b" }),
    );
    check(alertText(alert("want_match", 2, [match("a"), swap]), "P", objektName)).toBe(
      m.notification_want_match_multiple({
        count: 2,
        list: "Mine",
        partner: "P",
        objekt: "name:a",
      }),
    );
  });

  test("a large total is written as the count since reading is", () => {
    check(alertText(alert("want_match", 1242), "P", objektName)).toContain("1,242 ");
  });

  test("no latest match draws nothing", () => {
    check(alertText(alert("want_match", 1, []), "P", objektName)).toBeNull();
  });

  test("a type this tab does not know draws nothing", () => {
    const notification: Parameters<typeof alertText>[0] = fromAny({
      ...alert("want_match", 1),
      type: "unknown",
    });
    check(alertText(notification, "P", objektName)).toBeNull();
  });

  test("every message holds the partner token, so the row can bold the name", () => {
    for (const type of ["want_match", "have_wanted"] as const) {
      for (const count of [1, 2]) {
        for (const reason of [undefined, "swap"] as const) {
          const notification = alert(type, count, [{ ...match("a"), reason }]);
          const text = alertText(notification, PARTNER_TOKEN, objektName);
          check(text).toContain(PARTNER_TOKEN);
        }
      }
    }
  });
});

describe("alertReasonLabel", () => {
  const withReason = (reason: AlertMatch["reason"]): AlertMatch => ({ ...match("a"), reason });

  test("a sale reads For sale on a want match and Wants to buy on a have wanted", () => {
    check(alertReasonLabel(alert("want_match", 1, [withReason("sale")]))).toBe(
      m.notification_reason_sale(),
    );
    check(alertReasonLabel(alert("have_wanted", 1, [withReason("sale")]))).toBe(
      m.notification_reason_wants_to_buy(),
    );
  });

  test("a swap reads Can swap on both types", () => {
    for (const type of ["want_match", "have_wanted"] as const) {
      check(alertReasonLabel(alert(type, 1, [withReason("swap")]))).toBe(
        m.notification_reason_swap(),
      );
    }
  });

  test("several matches led by a swap leave the label to the headline", () => {
    for (const type of ["want_match", "have_wanted"] as const) {
      check(alertReasonLabel(alert(type, 14, [withReason("swap")]))).toBeNull();
    }
    check(alertReasonLabel(alert("want_match", 14, [withReason("sale")]))).toBe(
      m.notification_reason_sale(),
    );
  });

  test("a sale label covers every objekt beside it, or is left out", () => {
    const label = (...reasons: AlertMatch["reason"][]) =>
      alertReasonLabel(alert("want_match", reasons.length, reasons.map(withReason)));
    check(label("sale", "sale")).toBe(m.notification_reason_sale());
    check(label("sale", "swap")).toBeNull();
    check(label("sale", undefined)).toBeNull();
  });

  test("a match with no reason, or no match, has no label", () => {
    check(alertReasonLabel(alert("want_match", 1))).toBeNull();
    check(alertReasonLabel(alert("want_match", 1, []))).toBeNull();
  });

  test("an alert from before reasons, made under Can swap, has no label", () => {
    const old = alert("want_match", 1);
    check(alertReasonLabel({ ...old, payload: { ...old.payload, match: "mutual" } })).toBeNull();
  });
});

describe("otherSlugs", () => {
  const others = (...slugs: string[]) =>
    otherSlugs(alert("want_match", slugs.length, slugs.map(match)).payload);

  test("leaves out the objekt the headline names, and names each once", () => {
    expect(others("a", "b", "c")).toEqual(["b", "c"]);
    expect(others("a", "a", "b")).toEqual(["b"]);
    expect(others("a", "b", "b")).toEqual(["b"]);
  });

  test("one match, or none, leaves nothing", () => {
    expect(others("a")).toEqual([]);
    expect(others()).toEqual([]);
  });
});

describe("sanctionText", () => {
  test("a warning and a trade block are their own messages", () => {
    check(sanctionText({ action: "warn", reason: "r", endsAt: null }, until)).toBe(
      m.notification_sanction_warn({ reason: "r" }),
    );
    check(sanctionText({ action: "trade_block", reason: "r", endsAt: null }, until)).toBe(
      m.notification_sanction_trade_block({ reason: "r" }),
    );
  });

  test("a timed chat mute says until when", () => {
    const stub = mock(until);
    check(sanctionText({ action: "chat_mute", reason: "r", endsAt: "2026-11-01" }, stub)).toBe(
      m.notification_sanction_chat_mute({ time: "until 2026-11-01", reason: "r" }),
    );
    expect(stub).toHaveBeenCalledWith("2026-11-01");
  });

  test("a chat mute with no end is the always message and asks for no time", () => {
    const stub = mock(until);
    check(sanctionText({ action: "chat_mute", reason: "r", endsAt: null }, stub)).toBe(
      m.notification_sanction_chat_mute_always({ reason: "r" }),
    );
    expect(stub).not.toHaveBeenCalled();
  });

  test("a banner removal names the profile and the reason", () => {
    const payload = {
      action: "banner_remove",
      reason: "r",
      endsAt: null,
      profile: { address: "0xabc", nickname: "kaede.k" },
    } as const;
    check(sanctionText(payload, until)).toBe(
      m.notification_sanction_banner_remove({ profile: "kaede.k", reason: "r" }),
    );
  });

  test("a banner removal on a profile with no nickname names its address", () => {
    const payload = {
      action: "banner_remove",
      reason: "r",
      endsAt: null,
      profile: { address: "0xabc", nickname: null },
    } as const;
    check(sanctionText(payload, until)).toBe(
      m.notification_sanction_banner_remove({ profile: "0xabc", reason: "r" }),
    );
  });

  test("a lifted mute or block says so without any reason", () => {
    check(sanctionText({ action: "chat_mute_lifted", reason: "r", endsAt: null }, until)).toBe(
      m.notification_sanction_chat_mute_lifted(),
    );
    check(sanctionText({ action: "trade_block_lifted", reason: "r", endsAt: null }, until)).toBe(
      m.notification_sanction_trade_block_lifted(),
    );
  });

  test("an action this tab does not know draws nothing", () => {
    check(sanctionText(fromAny({ action: "ban", reason: "r", endsAt: null }), until)).toBeNull();
  });
});

describe("sinceReadLabel", () => {
  const joined = (readAt: string | null, sinceRead?: number) => ({
    readAt,
    payload: { ...alert("want_match", 14).payload, sinceRead },
  });

  test("a read alert counts the matches that joined since", () => {
    check(sinceReadLabel(joined("2026-12-22T10:00:00Z", 5))).toBe(
      m.notification_more_since_read({ count: 5 }),
    );
  });

  test("an unread one, or one nothing has joined, says nothing", () => {
    check(sinceReadLabel(joined(null, 5))).toBeNull();
    check(sinceReadLabel(joined("2026-12-22T10:00:00Z"))).toBeNull();
  });
});

describe("updatesLabel", () => {
  test("one is its own message", () => {
    check(updatesLabel(1)).toBe(m.notification_updates_one());
  });

  test("more count the updates", () => {
    check(updatesLabel(2)).toBe(m.notification_updates({ count: 2 }));
    check(updatesLabel(999)).toBe(m.notification_updates({ count: 999 }));
  });
});

describe("ACTION_LABEL", () => {
  test("each action reads its own message", () => {
    const expected: Record<RowAction, string> = {
      send: m.notification_action_send(),
      open: m.chat_deal_open_trade(),
      review: m.notification_action_review(),
      feedback: m.notification_action_feedback(),
      renew: m.cosmo_session_renew(),
    };
    for (const action of Object.keys(expected) as RowAction[]) {
      check(ACTION_LABEL[action]()).toBe(expected[action]);
    }
  });
});

describe("expiryText", () => {
  const DAY = 86_400_000;
  const created = "2026-10-17T12:00:00.000Z";
  const ends = (ms: number) => ({ expiresAt: new Date(Date.parse(created) + ms).toISOString() });

  test("13 days, counted from the notice's own time", () => {
    check(expiryText(ends(13 * DAY + DAY / 2), created)).toBe(
      m.notification_cosmo_expiry_days({ count: 13 }),
    );
  });

  test("1 day has its own wording", () => {
    check(expiryText(ends(DAY + 1000), created)).toBe(m.notification_cosmo_expiry_one_day());
  });

  test("the last day reads today", () => {
    check(expiryText(ends(DAY / 2), created)).toBe(m.notification_cosmo_expiry_today());
  });

  test("an expiry outside the window draws nothing", () => {
    check(expiryText(ends(14 * DAY), created)).toBeNull();
    check(expiryText(ends(-1000), created)).toBeNull();
  });
});
