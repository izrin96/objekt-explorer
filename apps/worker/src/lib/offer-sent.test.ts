import { describe, expect, test } from "bun:test";

import { leftGiver, type LinkEvent, type SentItem, sentChanges, stuckItems } from "./offer-sent";

const item = (overrides: Partial<SentItem> = {}): SentItem => ({
  itemId: 10,
  offerId: 1,
  marked: false,
  objektId: "87",
  holders: ["0xgiver"],
  receivers: ["0xreceiver"],
  since: "2026-10-26T00:00:00.000Z",
  ...overrides,
});
const send = {
  objektId: "87",
  from: "0xgiver",
  to: "0xreceiver",
  timestamp: "2026-10-26 01:06:00+00",
};
const atReceiver = new Map([["87", "0xreceiver"]]);
const atGiver = new Map([["87", "0xgiver"]]);

describe("sentChanges", () => {
  test("marks a new early send with its time", () => {
    expect(sentChanges([item()], atReceiver, [send], new Set())).toEqual({
      mark: [{ itemId: 10, offerId: 1, at: send.timestamp }],
      clear: [],
    });
  });

  test("leaves a marked send that still holds", () => {
    expect(sentChanges([item({ marked: true })], atReceiver, [send], new Set())).toEqual({
      mark: [],
      clear: [],
    });
  });

  test("clears the mark once the objekt is back with its giver", () => {
    expect(sentChanges([item({ marked: true })], atGiver, [send], new Set())).toEqual({
      mark: [],
      clear: [{ itemId: 10, offerId: 1 }],
    });
  });

  test("never marks still with the giver", () => {
    expect(sentChanges([item()], atGiver, [], new Set())).toEqual({ mark: [], clear: [] });
  });

  test("a kept objekt stays marked though it was sent before its offer", () => {
    const kept = item({ marked: true, since: new Date(send.timestamp).toISOString() });
    expect(sentChanges([kept], atReceiver, [send], new Set())).toEqual({ mark: [], clear: [] });
  });

  test("skips offers this run cancels", () => {
    expect(sentChanges([item()], atReceiver, [send], new Set([1]))).toEqual({
      mark: [],
      clear: [],
    });
    expect(sentChanges([item({ marked: true })], atGiver, [], new Set([1]))).toEqual({
      mark: [],
      clear: [],
    });
  });
});

describe("stuckItems", () => {
  const stuck = new Set(["87"]);

  test("the giver still has it and can't send it", () => {
    expect(stuckItems([item()], atGiver, [], stuck)).toEqual([item()]);
  });

  test("only the stuck one of an offer's two", () => {
    const other = item({ itemId: 11, objektId: "88" });
    expect(stuckItems([other, item()], atGiver, [], stuck)).toEqual([item()]);
  });

  test("not once it reached the other side", () => {
    expect(stuckItems([item()], atReceiver, [send], stuck)).toEqual([]);
  });

  test("the other side passed it on", () => {
    const passedOn = new Map([["87", "0xelse"]]);
    expect(stuckItems([item()], passedOn, [send], stuck)).toEqual([item()]);
  });

  test("the other side already had it before the offer", () => {
    expect(stuckItems([item()], atReceiver, [], stuck)).toEqual([item()]);
  });

  test("not while it can be transferred", () => {
    expect(stuckItems([item()], atGiver, [], new Set())).toEqual([]);
  });
});

describe("leftGiver", () => {
  const offer = { fromUserId: "giver", toUserId: "receiver" };
  const moved = (overrides: Partial<SentItem> = {}) => ({ ...item(overrides), offer });
  const away = { ...send, to: "0xElse" };
  const link = (overrides: Partial<LinkEvent> = {}): LinkEvent => ({
    address: "0xOld",
    userId: "receiver",
    event: "unlinked",
    at: "2026-10-26 02:00:00.123456+00",
    ...overrides,
  });

  test("sent to somebody else", () => {
    expect(leftGiver([moved()], [away], [])).toEqual([moved()]);
  });

  test("not when the profile was unlinked and still holds it", () => {
    expect(leftGiver([moved({ holders: ["0xother"] })], [], [])).toEqual([]);
  });

  test("not when an unlinked profile is the one that sent it", () => {
    expect(leftGiver([moved({ holders: ["0xother"] })], [away], [])).toEqual([]);
  });

  test("not when the receiver passed it on", () => {
    const passedOn = { ...send, from: "0xreceiver", to: "0xelse" };
    expect(leftGiver([moved()], [send, passedOn], [])).toEqual([]);
  });

  test("not for a move between the giver's own wallets", () => {
    const own = moved({ holders: ["0xgiver", "0xsecond"] });
    expect(leftGiver([own], [{ ...send, to: "0xsecond" }], [])).toEqual([]);
  });

  test("moved to a second wallet, then out of it", () => {
    const own = moved({ holders: ["0xgiver", "0xsecond"] });
    const hops = [
      { ...send, to: "0xsecond" },
      { ...away, from: "0xSecond" },
    ];
    expect(leftGiver([own], hops, [])).toEqual([own]);
  });

  test("not for a transfer from before the offer", () => {
    expect(leftGiver([moved()], [{ ...away, timestamp: "2026-10-25 23:59:59+00" }], [])).toEqual(
      [],
    );
  });

  test("two items of one offer, each by its own transfer", () => {
    const second = moved({ itemId: 11, objektId: "88" });
    expect(leftGiver([moved(), second], [away], [])).toEqual([moved()]);
    expect(leftGiver([moved(), second], [away, { ...away, objektId: "88" }], [])).toEqual([
      moved(),
      second,
    ]);
  });

  const toOld = { ...send, to: "0xold" };

  test("not when the receiver unlinked the profile it was sent to, before it was marked", () => {
    expect(leftGiver([moved()], [toOld], [link()])).toEqual([]);
  });

  test("not when the receiver unlinked the profile it was sent to, once it was marked", () => {
    const marked = moved({ marked: true, since: new Date(send.timestamp).toISOString() });
    expect(leftGiver([marked], [toOld], [link()])).toEqual([]);
  });

  test("not when the giver unlinked the profile they moved it to", () => {
    expect(leftGiver([moved()], [toOld], [link({ userId: "giver" })])).toEqual([]);
  });

  test("sent to a wallet a third person unlinked later", () => {
    expect(leftGiver([moved()], [toOld], [link({ userId: "third" })])).toEqual([moved()]);
  });

  test("sent to a wallet the receiver had already unlinked", () => {
    const before = link({ at: "2026-10-26 01:00:00+00" });
    expect(leftGiver([moved()], [toOld], [before])).toEqual([moved()]);
  });

  test("sent to a wallet linked only afterwards, then unlinked", () => {
    const linked = link({ event: "linked", at: "2026-10-26 01:30:00+00" });
    expect(leftGiver([moved()], [toOld], [link(), linked])).toEqual([moved()]);
  });

  test("unlinked, linked again and unlinked again", () => {
    const events = [
      link({ at: "2026-10-26 04:00:00+00" }),
      link({ event: "linked", at: "2026-10-26 03:00:00+00" }),
      link(),
    ];
    expect(leftGiver([moved()], [toOld], events)).toEqual([]);
  });

  test("sent to an unlinked profile, sent back, then sent to a stranger", () => {
    const later = { ...away, timestamp: "2026-10-26 05:00:00+00" };
    expect(leftGiver([moved()], [toOld, later], [link()])).toEqual([moved()]);
  });
});
