import { describe, expect, test } from "bun:test";

import { OFFER_STATUSES, type OfferItemView } from "@repo/api/schemas/offer";

import { allSent, endedLine, endWarning } from "./sent";

const item = (overrides: Partial<OfferItemView> = {}): OfferItemView => ({
  collectionSlug: "cream02-chaewon-361z",
  objektId: "1",
  serial: 87,
  serialEstimated: false,
  listSlug: null,
  sentAt: "2026-10-26T01:06:00.000Z",
  notWanted: false,
  ...overrides,
});

describe("allSent", () => {
  test("both sides sent", () => {
    expect(allSent({ give: [item()], get: [item({ objektId: "2" })] })).toBe(true);
  });

  test("one side not sent yet", () => {
    expect(allSent({ give: [item()], get: [item({ objektId: "2", sentAt: null })] })).toBe(false);
  });

  test("an any-copy item never counts as sent", () => {
    expect(allSent({ give: [item()], get: [item({ objektId: null })] })).toBe(false);
  });

  test("an empty side", () => {
    expect(allSent({ give: [item()], get: [] })).toBe(false);
    expect(allSent({ give: [], get: [item()] })).toBe(false);
  });
});

const labelOf = (entry: OfferItemView) => `#${entry.objektId}`;
const unsent = item({ objektId: "9", sentAt: null });
const names = { name: "mina", labelOf };

describe("endWarning", () => {
  test("nothing sent asks nothing", () => {
    expect(endWarning({ give: [unsent], get: [unsent] }, "decline", names)).toBeNull();
  });

  test("the partner sent one", () => {
    const offer = { give: [unsent], get: [item()] };
    expect(endWarning(offer, "decline", names)).toEqual({
      title: "#1 was already sent",
      body: "mina sent it to you. Declining doesn't send it back: settle any return in chat.",
    });
    expect(endWarning(offer, "withdraw", names)?.body).toBe(
      "mina sent it to you. Withdrawing doesn't send it back: settle any return in chat.",
    );
  });

  test("the viewer sent one", () => {
    const offer = { give: [item()], get: [unsent] };
    expect(endWarning(offer, "decline", names)?.body).toBe(
      "You sent it to mina. Declining doesn't bring it back: settle any return in chat.",
    );
    expect(endWarning(offer, "withdraw", names)?.body).toBe(
      "You sent it to mina. Withdrawing doesn't bring it back: settle any return in chat.",
    );
  });

  test("several from one person", () => {
    const two = [item(), item({ objektId: "2" })];
    expect(endWarning({ give: [], get: two }, "decline", names)).toEqual({
      title: "2 objekts were already sent",
      body: "mina sent them to you. Declining doesn't send them back: settle any return in chat.",
    });
    expect(endWarning({ give: [], get: two }, "withdraw", names)?.body).toBe(
      "mina sent them to you. Withdrawing doesn't send them back: settle any return in chat.",
    );
    expect(endWarning({ give: two, get: [] }, "decline", names)?.body).toBe(
      "You sent them to mina. Declining doesn't bring them back: settle any return in chat.",
    );
    expect(endWarning({ give: two, get: [] }, "withdraw", names)?.body).toBe(
      "You sent them to mina. Withdrawing doesn't bring them back: settle any return in chat.",
    );
  });

  test("both sent", () => {
    const offer = { give: [item(), item({ objektId: "2" })], get: [item({ objektId: "3" })] };
    expect(endWarning(offer, "decline", names)).toEqual({
      title: "3 objekts were already sent",
      body: "You sent 2 and mina sent 1. Declining doesn't return them: settle any return in chat.",
    });
    expect(endWarning(offer, "withdraw", names)?.body).toBe(
      "You sent 2 and mina sent 1. Withdrawing doesn't return them: settle any return in chat.",
    );
  });
});

describe("endedLine", () => {
  const sides = { give: [unsent], get: [item()] };

  test("on every offer that ended without a trade, and no other", () => {
    const shown = OFFER_STATUSES.filter((status) => endedLine({ ...sides, status }, labelOf));
    expect(shown).toEqual(["declined", "withdrawn", "countered", "cancelled", "expired"]);
  });

  test("names one, counts several, and is silent when nothing was sent", () => {
    expect(endedLine({ ...sides, status: "expired" }, labelOf)).toBe(
      "#1 was sent before this offer ended. It isn't returned automatically: settle any return in chat.",
    );
    expect(endedLine({ give: [item()], get: [item()], status: "expired" }, labelOf)).toBe(
      "2 objekts were sent before this offer ended. They aren't returned automatically: settle any return in chat.",
    );
    expect(endedLine({ give: [unsent], get: [], status: "expired" }, labelOf)).toBeNull();
  });
});
