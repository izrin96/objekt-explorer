import { describe, test } from "bun:test";

import { TRADE_EXPIRE_DAYS } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { check } from "@/test/check";

import { type Deadline, type Leg, type NextStep, type StepKind, nextStep } from "./next-step";
import {
  askCancelText,
  bannerChipText,
  cancelMoneyText,
  deadlineText,
  endedText,
  noteText,
  payText,
  ratingTitle,
  stepChipText,
  unverifiedText,
  yourTurnText,
} from "./next-step-text";
import { ACCEPTED, DAY, copy, leg, trade, verified } from "./trade-fixture";

const NOW = new Date(ACCEPTED).getTime() + 4 * DAY;
const FORMAT = {
  left: (iso: string) => `L(${iso})`,
  date: (iso: string) => `D(${iso})`,
  until: (iso: string) => `U(${iso})`,
};
const AT = "2026-10-20T12:00:00.000Z";
const nameOf = (l: Leg) => `#${l.serial}`;

describe("endedText", () => {
  const ended = (
    status: "failed" | "cancelled",
    cancelReason: Parameters<typeof endedText>[0]["cancelReason"],
    cancelledByYou: boolean | null = null,
    verified = 1,
  ) =>
    endedText(
      { status, cancelReason, cancelledByYou, progress: { verified, total: 2 } },
      "binary.bin",
    );

  test("failed and expired", () => {
    check(ended("failed", "expired")).toBe(
      `Not every transfer was verified within ${TRADE_EXPIRE_DAYS} days. You can report a problem.`,
    );
  });

  test("failed for another reason", () => {
    check(ended("failed", null)).toBe(
      "An objekt went to someone else after a transfer was verified. You can report a problem.",
    );
  });

  test("failed with only a different copy sent", () => {
    check(ended("failed", null, null, 0)).toBe(
      "An objekt went to someone else after a different copy was sent. You can report a problem.",
    );
    check(ended("failed", "expired", null, 0)).toBe(ended("failed", "expired"));
  });

  test("cancelled because the token moved", () => {
    check(ended("cancelled", "token_moved")).toBe(
      "An objekt left the wallet before any transfer was verified.",
    );
  });

  test("cancelled because the objekt is not transferable", () => {
    check(ended("cancelled", "not_transferable")).toBe(
      "An objekt can no longer be transferred, and nothing had been sent yet.",
    );
  });

  test("cancelled and expired", () => {
    check(ended("cancelled", "expired")).toBe(
      `No transfer was verified within ${TRADE_EXPIRE_DAYS} days.`,
    );
  });

  test("cancelled by you", () => {
    check(ended("cancelled", null, true)).toBe("You cancelled this trade.");
  });

  test("cancelled by them, and by null", () => {
    check(ended("cancelled", null, false)).toBe("binary.bin cancelled this trade.");
    check(ended("cancelled", null, null)).toBe("binary.bin cancelled this trade.");
  });

  test("cancelled by agreement reads the same whoever asked", () => {
    for (const byYou of [true, false]) {
      check(ended("cancelled", "agreed", byYou)).toBe(
        "You and binary.bin agreed to cancel this trade.",
      );
    }
  });
});

describe("ratingTitle", () => {
  const title = (overrides: Parameters<typeof trade>[0]) =>
    ratingTitle(trade(overrides), "binary.bin");

  test("names the fault only when the partner is at fault", () => {
    check(title({ status: "failed", partnerAtFault: true })).toBe(
      "Rate binary.bin: they didn't send their part",
    );
    check(title({ status: "failed" })).toBe("Rate your trade with binary.bin");
    check(title({ status: "completed" })).toBe("Rate your trade with binary.bin");
  });
});

describe("unverifiedText", () => {
  const closed = (...substitutes: ReturnType<typeof copy>[]) =>
    leg({ fromYou: false, open: false, state: "closed", substitutes });
  const failed = (...legs: Leg[]) => unverifiedText(trade({ status: "failed", legs }));
  const declined = (txHash: string) => copy({ status: "declined", txHash, acceptBy: null });

  test("nothing at all", () => {
    check(failed(closed(), closed())).toBe("Nothing was sent");
  });

  test("one different copy, also when two legs hold it", () => {
    check(failed(closed(declined("0x1")), closed())).toBe("Only a different copy was sent");
    check(failed(closed(declined("0x1")), closed(declined("0x1")))).toBe(
      "Only a different copy was sent",
    );
  });

  test("several different copies", () => {
    check(failed(closed(declined("0x1"), copy({ txHash: "0x2" })))).toBe(
      "Only different copies were sent",
    );
  });

  test("no summary while the trade runs or once a transfer verified", () => {
    check(unverifiedText(trade({ legs: [leg({ substitutes: [copy()] })] }))).toBeNull();
    check(failed(verified(), closed(declined("0x1")))).toBeNull();
  });
});

describe("payText", () => {
  const i = { name: "binary.bin", amount: "$10.00" };

  test("the viewer pays", () => {
    check(payText("you", i)).toBe(
      "If you haven't paid yet, agree with binary.bin when to pay $10.00. You pay outside the site, and we can't see payments.",
    );
  });

  test("the other person pays", () => {
    check(payText("them", i)).toBe(
      "Agree on payment with binary.bin before you send. They pay $10.00 outside the site, and we can't see payments.",
    );
  });
});

describe("cancelMoneyText", () => {
  const topup = { amount: "40.00", currency: "USD" };

  test("tells the payer to settle, and the payee to return", () => {
    check(cancelMoneyText({ ...topup, payer: "you" }, "binary.bin")).toBe(
      "If you already paid $40.00, settle that with binary.bin first. You can report a problem for 14 days after it is cancelled.",
    );
    check(cancelMoneyText({ ...topup, payer: "them" }, "binary.bin")).toBe(
      "If binary.bin already paid you $40.00, return it first. They can report a problem for 14 days after it is cancelled.",
    );
  });

  test("says nothing with no top-up", () => {
    check(cancelMoneyText(null, "binary.bin")).toBe(null);
  });
});

describe("askCancelText", () => {
  test("they asked", () => {
    const text = askCancelText("theyAskCancel", "binary.bin");
    check(text.title).toBe("binary.bin asked to cancel this trade");
    check(text.body).toBe(
      "If you accept, the trade ends as cancelled. Objekts already sent are not returned automatically: settle any return in chat.",
    );
  });

  test("you asked", () => {
    const text = askCancelText("youAskCancel", "binary.bin");
    check(text.title).toBe("You asked binary.bin to cancel this trade");
    check(text.body).toBe("The trade carries on until they answer.");
  });
});

describe("deadlineText", () => {
  const text = (d: Deadline) => deadlineText(d, FORMAT);

  test("ends", () => {
    check(text({ kind: "ends", at: AT })).toEqual({
      label: "Ends",
      value: `in L(${AT})`,
      note: `D(${AT})`,
    });
  });

  test("endsHeld", () => {
    check(text({ kind: "endsHeld", at: AT })).toEqual({
      label: "Ends",
      value: "Paused",
      note: `Was D(${AT})`,
    });
  });

  test("decide", () => {
    check(text({ kind: "decide", at: AT })).toEqual({
      label: "Decide",
      value: `L(${AT}) left`,
      note: `D(${AT})`,
    });
  });

  test("copyLeft", () => {
    check(text({ kind: "copyLeft", at: AT })).toEqual({
      label: "Counts as accepted",
      value: `in L(${AT})`,
      note: `D(${AT})`,
    });
  });

  test("rateBy", () => {
    check(text({ kind: "rateBy", at: AT })).toEqual({
      label: "Rate by",
      value: `D(${AT})`,
      note: "Change it until then",
    });
  });

  test("rateUntil", () => {
    check(text({ kind: "rateUntil", at: AT })).toEqual({
      label: "Change until",
      value: `D(${AT})`,
      note: null,
    });
  });

  test("ended with a date", () => {
    check(text({ kind: "ended", at: AT })).toEqual({
      label: "Ended",
      value: `D(${AT})`,
      note: null,
    });
  });

  test("ended without a date has no deadline", () => {
    check(text({ kind: "ended", at: null })).toBeNull();
  });
});

describe("noteText", () => {
  const away = fromPartial<NonNullable<Leg["away"]>>({ breaksAt: AT });
  const text = (kind: "ownStuck" | "theirStuck" | "ownAway" | "ownAwayHeld" | "theirAway") =>
    noteText(
      { kind, leg: leg({ away }) },
      { name: "binary.bin", objekt: "A201Z #722", until: FORMAT.until },
    );

  test("ownStuck", () => {
    check(text("ownStuck")).toBe("Your A201Z #722 can't be sent right now");
  });

  test("theirStuck", () => {
    check(text("theirStuck")).toBe("binary.bin's A201Z #722 can't be sent right now.");
  });

  test("ownAway", () => {
    check(text("ownAway")).toBe(
      `Your A201Z #722 left your wallet. Bring it back or send it by U(${AT}), or the trade ends.`,
    );
  });

  test("ownAwayHeld", () => {
    check(text("ownAwayHeld")).toBe(
      `Your A201Z #722 left your wallet. Bring it back by U(${AT}), or the trade ends.`,
    );
  });

  test("theirAway", () => {
    check(text("theirAway")).toBe(
      `binary.bin's A201Z #722 left their wallet. The trade ends unless it's back or delivered by U(${AT}).`,
    );
  });

  test("an away note without an away leg has an empty date", () => {
    check(
      noteText(
        { kind: "ownAway", leg: leg() },
        { name: "binary.bin", objekt: "A201Z #722", until: FORMAT.until },
      ),
    ).toBe("Your A201Z #722 left your wallet. Bring it back or send it by , or the trade ends.");
  });
});

describe("yourTurnText", () => {
  const turn = (t: ReturnType<typeof trade>) => {
    const step = nextStep(t, NOW);
    if (step.kind !== "yourTurn") throw new Error(`expected yourTurn, got ${step.kind}`);
    return step as Extract<NextStep, { kind: "yourTurn" }>;
  };

  test("one leg puts its name in the title", () => {
    const step = turn(trade({ legs: [leg({ serial: 722 }), leg({ fromYou: false })] }));
    check(yourTurnText(step, "binary.bin", nameOf)).toEqual({
      title: "Your turn: send #722 to binary.bin",
      body: "It shows as verified here a few minutes after you send it.",
    });
  });

  test("the partner's receiving profile names who to send to, not who they are", () => {
    const step = turn(
      trade({
        legs: [leg({ serial: 722 }), verified({ fromYou: false })],
        firstSender: { userId: "p", you: false, sent: true },
      }),
    );
    const text = yourTurnText(step, "binary.bin", nameOf, { sendTo: "binary_b" });
    check(text.title).toBe("Your turn: send #722 to binary_b");
    check(text.body).toContain("binary.bin");
    check(text.body).not.toContain("binary_b");
  });

  test("two legs give a count", () => {
    const step = turn(trade({ legs: [leg(), leg(), leg({ fromYou: false })] }));
    check(yourTurnText(step, "binary.bin", nameOf).title).toBe(
      "Your turn: send 2 objekts to binary.bin",
    );
  });

  test("you send first", () => {
    const step = turn(trade({ firstSender: { userId: "p", you: true, sent: false } }));
    check(yourTurnText(step, "binary.bin", nameOf).body).toBe(
      "We suggested you send first. It's a suggestion: nothing stops either of you.",
    );
  });

  test("they send first: the title gives the order, and names them rather than their profile", () => {
    const firstSender = { userId: "p", you: false, sent: false };
    const one = turn(trade({ legs: [leg({ serial: 722 }), leg({ fromYou: false })], firstSender }));
    check(yourTurnText(one, "binary.bin", nameOf, { sendTo: "binary_b" })).toEqual({
      title: "binary.bin sends first, then you send #722",
      body: "It's a suggestion: nothing stops either of you.",
    });
    const two = turn(trade({ legs: [leg(), leg(), leg({ fromYou: false })], firstSender }));
    check(yourTurnText(two, "binary.bin", nameOf).title).toBe(
      "binary.bin sends first, then you send 2 objekts",
    );
  });

  describe("a partner who can't trade", () => {
    const firstSender = { userId: "p", you: false, sent: false };
    const date = () => "Oct 22";
    const text = (over: Parameters<typeof trade>[0], format: typeof date | null = date) =>
      yourTurnText(turn(trade({ firstSender, ...over })), "binary.bin", nameOf, {
        sendTo: "binary_b",
        date: format,
      });

    test("trade blocked", () => {
      check(text({ partnerHold: "letThemFirst" })).toEqual({
        title: "Let binary.bin send first",
        body: "Their account can't trade right now. Send only after theirs is verified.",
      });
    });

    test("banned, while the viewer can cancel", () => {
      check(text({ partnerHold: "dontSend" })).toEqual({
        title: "Don't send to binary.bin",
        body: "Their account can't trade right now. You can cancel this trade.",
      });
    });

    test("banned, once cancelling is locked: the end, only where a date can show", () => {
      const locked = { partnerHold: "dontSend", canCancel: false } as const;
      check(text(locked).body).toBe(
        "Their account can't trade right now. If their part doesn't arrive, the trade ends by itself on Oct 22.",
      );
      check(text(locked, null).body).toBe("Their account can't trade right now.");
    });

    test("banned, past the end while it is paused: no date", () => {
      const late = nextStep(
        trade({ firstSender, partnerHold: "dontSend", canCancel: false }),
        Date.parse(ACCEPTED) + 15 * DAY,
      );
      if (late.kind !== "yourTurn") throw new Error(`expected yourTurn, got ${late.kind}`);
      check(yourTurnText(late, "binary.bin", nameOf, { date }).body).toBe(
        "Their account can't trade right now.",
      );
    });

    test("chips", () => {
      const chip = (partnerHold: "letThemFirst" | "dontSend") =>
        bannerChipText(nextStep(trade({ firstSender, partnerHold }), NOW));
      check(chip("letThemFirst")).toBe("In progress · they send first");
      check(chip("dontSend")).toBe("In progress · don't send");
    });

    test("payment lines under a ban", () => {
      const i = { name: "binary.bin", amount: "$10.00" };
      check(payText("dontPay", i)).toBe(
        "If you haven't paid $10.00 yet, don't. You pay outside the site, and we can't see payments.",
      );
      check(payText("onlyIfPaid", i)).toBe(
        "binary.bin's account can't trade right now. Send only if they have already paid you $10.00. We can't see payments.",
      );
    });
  });

  test("they have sent everything, suggested first or not", () => {
    for (const you of [false, true]) {
      const step = turn(
        trade({
          legs: [leg(), verified({ fromYou: false })],
          firstSender: { userId: "p", you, sent: you === false },
        }),
      );
      check(yourTurnText(step, "binary.bin", nameOf).body).toBe(
        "binary.bin has sent everything, so it's your turn.",
      );
    }
  });
});

describe("bannerChipText", () => {
  const chip = (you: boolean, sent: boolean) =>
    bannerChipText(
      nextStep(
        trade({
          legs: [leg(), sent ? verified({ fromYou: false }) : leg({ fromYou: false })],
          firstSender: { userId: "p", you, sent },
        }),
        NOW,
      ),
    );

  test("they send first, until they have sent", () => {
    check(chip(false, false)).toBe("In progress · they send first");
    check(chip(false, true)).toBe("In progress · your turn");
  });

  test("you send first", () => {
    check(chip(true, false)).toBe("In progress · your turn");
  });

  test("any other step reads as its kind does", () => {
    const theirs = nextStep(
      trade({
        legs: [verified(), leg({ fromYou: false })],
        firstSender: { userId: "p", you: false, sent: false },
      }),
      NOW,
    );
    check(bannerChipText(theirs)).toBe("In progress · their turn");
  });
});

describe("stepChipText", () => {
  const CHIPS: Record<StepKind, string> = {
    yourTurn: "In progress · your turn",
    theirTurn: "In progress · their turn",
    youDecide: "In progress · you decide",
    theyDecide: "In progress · they decide",
    stuck: "In progress · can't send",
    theyAskCancel: "In progress · they asked to cancel",
    youAskCancel: "In progress · you asked to cancel",
    completed: "Completed",
    failed: "Failed",
    cancelled: "Cancelled",
  };

  for (const [kind, words] of Object.entries(CHIPS)) {
    test(kind, () => {
      check(stepChipText(kind as StepKind)).toBe(words);
    });
  }
});
