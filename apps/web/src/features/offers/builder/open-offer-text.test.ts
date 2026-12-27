import { expect, test } from "bun:test";

import { openOfferText, openOfferToName } from "./open-offer-text";

test("the viewer's own open offer is withdrawn", () => {
  expect(openOfferText({ id: 881, mine: true }, "rin.trades")).toBe(
    "You have an open offer to rin.trades, O-881. Sending this one withdraws it.",
  );
});

test("the partner's open offer is countered", () => {
  expect(openOfferText({ id: 882, mine: false }, "rin.trades")).toBe(
    "rin.trades has an open offer to you, O-882. Sending this one counters it, so you can't accept it any more.",
  );
});

test("a new offer names the open one, a counter doesn't, and with none there is no line", () => {
  const open = { id: 881, mine: true };
  expect(openOfferToName(open, false)).toBe(open);
  expect(openOfferToName(open, true)).toBeNull();
  expect(openOfferToName(null, false)).toBeNull();
  expect(openOfferToName(undefined, false)).toBeNull();
});
