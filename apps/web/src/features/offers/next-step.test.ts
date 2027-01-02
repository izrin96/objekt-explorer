import { describe, expect, test } from "bun:test";

import {
  canMarkReceived,
  legChip,
  nextStep,
  sideStatus,
  stepKind,
  stepTone,
  timeLeft,
} from "./next-step";
import { ACCEPTED, DAY, HOUR, confirmed, copy, leg, trade, verified } from "./trade-fixture";

const NOW = new Date(ACCEPTED).getTime() + 4 * DAY;
const step = (t: ReturnType<typeof trade>) => nextStep(t, NOW);
const ENDS = new Date(new Date(ACCEPTED).getTime() + 14 * DAY).toISOString();

describe("nextStep, ended", () => {
  test("completed, rateable", () => {
    const s = step(
      trade({
        status: "completed",
        legs: [verified(), verified({ fromYou: false })],
        canRate: true,
        rateUntil: "2026-10-30T00:00:00.000Z",
        endedAt: "2026-10-16T00:00:00.000Z",
      }),
    );
    expect(s).toMatchObject({
      kind: "completed",
      canRate: true,
      deadline: { kind: "rateBy", at: "2026-10-30T00:00:00.000Z" },
    });
  });

  test("completed, rated", () => {
    const s = step(
      trade({
        status: "completed",
        legs: [verified(), verified({ fromYou: false })],
        canRate: true,
        rating: "positive",
        rateUntil: "2026-10-30T00:00:00.000Z",
      }),
    );
    expect(s).toMatchObject({ deadline: { kind: "rateUntil", at: "2026-10-30T00:00:00.000Z" } });
  });

  test("completed with a leg marked as received", () => {
    const s = step(
      trade({
        status: "completed",
        legs: [verified(), confirmed({ fromYou: false })],
        endedAt: "2026-10-16T00:00:00.000Z",
      }),
    );
    expect(s).toMatchObject({
      kind: "completed",
      confirmed: true,
      canRate: false,
      deadline: { kind: "ended", at: "2026-10-16T00:00:00.000Z" },
    });
    expect(
      step(trade({ status: "completed", legs: [verified(), verified({ fromYou: false })] })),
    ).toMatchObject({ confirmed: false });
  });

  test("completed, window closed", () => {
    const s = step(trade({ status: "completed", endedAt: "2026-09-01T00:00:00.000Z" }));
    expect(s).toMatchObject({
      kind: "completed",
      canRate: false,
      deadline: { kind: "ended", at: "2026-09-01T00:00:00.000Z" },
    });
  });

  test("failed with and without rating", () => {
    const base = {
      status: "failed" as const,
      canReport: true,
      endedAt: "2026-10-20T00:00:00.000Z",
    };
    expect(
      step(trade({ ...base, canRate: true, rateUntil: "2026-11-01T00:00:00.000Z" })),
    ).toMatchObject({
      kind: "failed",
      canRate: true,
      canReport: true,
      deadline: { kind: "rateBy" },
    });
    expect(step(trade(base))).toMatchObject({
      kind: "failed",
      canRate: false,
      deadline: { kind: "ended", at: base.endedAt },
    });
  });

  test("cancelled, reportable until 14 days after the end", () => {
    const base = { status: "cancelled" as const, endedAt: "2026-12-25T10:00:00.000Z" };
    expect(step(trade({ ...base, canReport: true }))).toMatchObject({
      kind: "cancelled",
      reportUntil: "2027-01-08T10:00:00.000Z",
    });
    expect(step(trade({ ...base, canReport: false }))).toMatchObject({ reportUntil: null });
    expect(step(trade({ ...base, endedAt: null, canReport: true }))).toMatchObject({
      reportUntil: null,
    });
  });

  test("cancelled", () => {
    expect(step(trade({ status: "cancelled", endedAt: "2026-10-09T00:00:00.000Z" }))).toEqual({
      kind: "cancelled",
      reportUntil: null,
      primary: null,
      deadline: { kind: "ended", at: "2026-10-09T00:00:00.000Z" },
    });
  });
});

describe("nextStep, in progress", () => {
  test("your turn, with the end as deadline", () => {
    const s = step(trade({ canCancel: true }));
    expect(s).toMatchObject({
      kind: "yourTurn",
      canCancel: true,
      body: "send",
      deadline: { kind: "ends", at: ENDS },
    });
  });

  test("a request to cancel outranks a different copy and your turn", () => {
    const owed = leg();
    const decide = leg({ fromYou: false, substitutes: [copy()] });
    const at = "2026-10-12T11:22:00.000Z";
    const they = step(
      trade({ legs: [verified(), owed, decide], cancelRequest: { byYou: false, at } }),
    );
    expect(they).toMatchObject({
      kind: "theyAskCancel",
      at,
      primary: "decide",
      deadline: { kind: "ends", at: ENDS },
    });
    const you = step(
      trade({ legs: [verified(), owed, decide], cancelRequest: { byYou: true, at } }),
    );
    expect(you).toMatchObject({ kind: "youAskCancel", at, primary: null });
  });

  test("an ended trade ignores a request still pending", () => {
    const ended = trade({
      status: "completed",
      legs: [verified(), verified({ fromYou: false })],
      cancelRequest: { byYou: false, at: "2026-10-12T11:22:00.000Z" },
    });
    expect(stepKind(ended)).toBe("completed");
  });

  test("the earliest acceptBy among several copies wins", () => {
    const late = leg({
      fromYou: false,
      substitutes: [copy({ id: 91, acceptBy: "2026-10-20T00:00:00.000Z" })],
    });
    const early = leg({
      fromYou: false,
      substitutes: [copy({ id: 92, acceptBy: "2026-10-17T00:00:00.000Z" })],
    });
    const s = step(trade({ legs: [late, early] }));
    expect(s).toMatchObject({ kind: "youDecide", copy: { id: 92 } });
    expect(s.deadline).toEqual({ kind: "decide", at: "2026-10-17T00:00:00.000Z" });
  });

  test("of one leg's copies, the earliest sent takes the banner", () => {
    const l = leg({
      fromYou: false,
      substitutes: [
        copy({ id: 93, at: "2026-10-09T00:00:00.000Z", acceptBy: "2026-10-20T00:00:00.000Z" }),
        copy({ id: 94, at: "2026-10-10T00:00:00.000Z", acceptBy: null }),
      ],
    });
    expect(step(trade({ legs: [leg(), l] }))).toMatchObject({
      kind: "youDecide",
      copy: { id: 93 },
    });
  });

  test("you sent a copy while they still owe: they decide", () => {
    const held = leg({ substitutes: [copy()] });
    expect(stepKind(trade({ legs: [held, leg({ fromYou: false })] }))).toBe("theyDecide");
  });

  test("a declined copy is no decision", () => {
    const l = leg({ fromYou: false, substitutes: [copy({ status: "declined" })] });
    expect(stepKind(trade({ legs: [verified(), l] }))).toBe("theirTurn");
  });

  test("both parties owing is your turn, with the first-sender body", () => {
    const first = (you: boolean, sent: boolean) =>
      step(trade({ firstSender: { userId: "u", you, sent } }));
    expect(first(true, false)).toMatchObject({ kind: "yourTurn", body: "firstYou" });
    expect(first(false, false)).toMatchObject({ kind: "yourTurn", body: "firstThem" });
  });

  test("once the partner has sent everything, whoever was suggested", () => {
    const body = (you: boolean, theirs: ReturnType<typeof leg>[]) =>
      step(trade({ legs: [leg(), ...theirs], firstSender: { userId: "u", you, sent: false } }));
    const all = [verified({ fromYou: false }), verified({ fromYou: false })];
    const part = [verified({ fromYou: false }), leg({ fromYou: false })];
    const none = [leg({ fromYou: false })];
    expect(body(true, all)).toMatchObject({ body: "theySentAll" });
    expect(body(true, part)).toMatchObject({ body: "firstYou" });
    expect(body(true, none)).toMatchObject({ body: "firstYou" });
    expect(body(false, all)).toMatchObject({ body: "theySentAll" });
    expect(body(false, part)).toMatchObject({ body: "firstThem" });
  });

  test("a partner who can't trade and still owes changes the body, not the step", () => {
    const held = (partnerHold: "letThemFirst" | "dontSend", sent = false) =>
      step(
        trade({
          partnerHold,
          legs: [leg(), sent ? verified({ fromYou: false }) : leg({ fromYou: false })],
          firstSender: { userId: "p", you: false, sent },
        }),
      );
    expect(held("letThemFirst")).toMatchObject({ kind: "yourTurn", body: "letThemFirst" });
    expect(held("dontSend")).toMatchObject({ kind: "yourTurn", body: "dontSend" });
    expect(held("letThemFirst", true)).toMatchObject({ kind: "yourTurn", body: "theySentAll" });
    expect(held("dontSend", true)).toMatchObject({ kind: "yourTurn", body: "theySentAll" });
    expect(stepTone(held("letThemFirst"))).toBe("progress");
    expect(stepTone(held("dontSend"))).toBe("warning");
    expect(stepTone(held("dontSend", true))).toBe("progress");
  });

  test("a cancel request comes before a partner who can't trade", () => {
    const s = step(
      trade({
        partnerHold: "dontSend",
        firstSender: { userId: "p", you: false, sent: false },
        cancelRequest: { byYou: false, at: ACCEPTED },
      }),
    );
    expect(s.kind).toBe("theyAskCancel");
  });

  test("only you give: a plain body", () => {
    const s = step(trade({ legs: [leg()], firstSender: { userId: "u", you: true, sent: false } }));
    expect(s).toMatchObject({ kind: "yourTurn", body: "send" });
  });

  test("you owe several legs", () => {
    const s = step(trade({ legs: [leg(), leg(), leg({ fromYou: false })] }));
    expect(s).toMatchObject({ kind: "yourTurn" });
    expect(s.kind === "yourTurn" && s.legs).toHaveLength(2);
  });

  test("stuck beside a sendable leg: your turn with a note", () => {
    const s = step(trade({ legs: [leg({ stuck: true }), leg(), leg({ fromYou: false })] }));
    expect(s.kind).toBe("yourTurn");
    expect(s.kind === "yourTurn" && s.notes.map((n) => n.kind)).toEqual(["ownStuck"]);
  });

  test("only stuck legs owed: stuck", () => {
    const s = step(trade({ legs: [leg({ stuck: true }), verified({ fromYou: false })] }));
    expect(s.kind).toBe("stuck");
  });

  test("they decide: every owed leg holds a pending copy", () => {
    const held = leg({ substitutes: [copy()] });
    const s = step(trade({ legs: [held, verified({ fromYou: false })] }));
    expect(s).toMatchObject({ kind: "theyDecide", deadline: { kind: "copyLeft" } });
  });

  test("a sendable leg beside a held copy is still your turn", () => {
    const held = leg({ substitutes: [copy()] });
    expect(stepKind(trade({ legs: [held, leg(), leg({ fromYou: false })] }))).toBe("yourTurn");
  });

  test("their turn, with their stuck leg as a note", () => {
    const theirs = leg({ fromYou: false, stuck: true });
    const s = step(trade({ legs: [verified(), theirs], canReport: true }));
    expect(s).toMatchObject({ kind: "theirTurn", canReport: true });
    expect(s.kind === "theirTurn" && s.notes.map((n) => n.kind)).toEqual(["theirStuck"]);
  });

  test("a cash trade where only you pay is their turn", () => {
    expect(stepKind(trade({ legs: [leg({ fromYou: false })] }))).toBe("theirTurn");
  });

  test("a cash trade where only you give is your turn", () => {
    expect(stepKind(trade({ legs: [leg()] }))).toBe("yourTurn");
  });

  test("notes: own stuck, then theirs, once each; the indexer adds none", () => {
    const s = step(
      trade({
        indexerBehind: true,
        legs: [leg({ stuck: true }), leg(), leg({ fromYou: false, stuck: true })],
      }),
    );
    expect(s.kind === "yourTurn" && s.notes.map((n) => n.kind)).toEqual(["ownStuck", "theirStuck"]);
  });

  test("an objekt away from its giver is a note for both parties, after the stuck ones", () => {
    const away = { at: "2026-10-12T01:16:04.000Z", breaksAt: "2026-10-13T01:16:04.000Z" };
    const mine = step(trade({ legs: [leg({ away }), leg(), leg({ fromYou: false })] }));
    expect(mine.kind === "yourTurn" && mine.notes.map((n) => n.kind)).toEqual(["ownAway"]);
    const theirs = step(trade({ legs: [verified(), leg({ fromYou: false, stuck: true, away })] }));
    expect(theirs.kind === "theirTurn" && theirs.notes.map((n) => n.kind)).toEqual([
      "theirStuck",
      "theirAway",
    ]);
  });

  test("an objekt away while the partner can't trade: the note doesn't say to send it", () => {
    const away = { at: "2026-10-12T01:16:04.000Z", breaksAt: "2026-10-13T01:16:04.000Z" };
    const kinds = (over: Parameters<typeof trade>[0], sent = false) => {
      const s = step(
        trade({
          legs: [leg({ away }), leg({ fromYou: false })],
          firstSender: { userId: "them", you: false, sent },
          ...over,
        }),
      );
      return "notes" in s && s.notes.map((n) => n.kind);
    };
    expect(kinds({})).toEqual(["ownAway"]);
    expect(kinds({ partnerHold: "dontSend" })).toEqual(["ownAwayHeld"]);
    expect(kinds({ partnerHold: "letThemFirst" })).toEqual(["ownAwayHeld"]);
    expect(kinds({ partnerHold: "dontSend" }, true)).toEqual(["ownAway"]);
    const firstSender = { userId: "me", you: true, sent: false };
    expect(kinds({ partnerHold: "letThemFirst", firstSender })).toEqual(["ownAway"]);
  });

  test("a closed leg's away time shows nothing", () => {
    const away = { at: "2026-10-12T01:16:04.000Z", breaksAt: "2026-10-13T01:16:04.000Z" };
    const s = step(trade({ legs: [verified({ away }), leg({ fromYou: false })] }));
    expect(s.kind === "theirTurn" && s.notes).toEqual([]);
  });

  test("the indexer being behind adds no note in any in-progress state", () => {
    const behind = (legs: ReturnType<typeof leg>[]) => step(trade({ indexerBehind: true, legs }));
    for (const s of [
      behind([leg({ fromYou: false, substitutes: [copy()] })]),
      behind([leg({ stuck: true })]),
      behind([leg({ substitutes: [copy()] })]),
      behind([leg({ fromYou: false })]),
    ]) {
      expect("notes" in s && s.notes).toEqual([]);
    }
  });

  test("past 14 days: the end is held, never negative", () => {
    const late = nextStep(trade(), new Date(ENDS).getTime() + HOUR);
    expect(late.deadline).toEqual({ kind: "endsHeld", at: ENDS });
  });

  test("a copy without acceptBy falls back to the end", () => {
    const l = leg({ fromYou: false, substitutes: [copy({ acceptBy: null })] });
    expect(step(trade({ legs: [l] })).deadline).toEqual({ kind: "ends", at: ENDS });
  });
});

describe("nextStep, primary", () => {
  test("your turn has none: objekts are sent in the Cosmo app", () => {
    expect(step(trade())).toMatchObject({ kind: "yourTurn", primary: null });
  });

  test("a decision decides", () => {
    expect(step(trade({ legs: [leg({ fromYou: false, substitutes: [copy()] })] })).primary).toBe(
      "decide",
    );
  });

  test("every other state has none", () => {
    const ended = { legs: [verified(), verified({ fromYou: false })] };
    for (const t of [
      trade({ legs: [verified(), leg({ fromYou: false })] }),
      trade({ legs: [leg({ stuck: true })] }),
      trade({ legs: [leg({ substitutes: [copy()] }), verified({ fromYou: false })] }),
      trade({ ...ended, status: "completed" }),
      trade({ ...ended, status: "failed" }),
      trade({ status: "cancelled" }),
    ]) {
      expect(step(t).primary).toBeNull();
    }
  });
});

describe("sideStatus", () => {
  test("their turn: sent and verified, waiting on them", () => {
    const t = trade({ legs: [verified(), leg({ fromYou: false })] });
    expect(sideStatus(t, "give")).toBe("sentVerified");
    expect(sideStatus(t, "get")).toBe("waitingOnThem");
  });

  test("your turn: you owe this, after you send", () => {
    const t = trade();
    expect(sideStatus(t, "give")).toBe("youOwe");
    expect(sideStatus(t, "get")).toBe("afterYouSend");
  });

  test("they send first: waiting on them, even once part of it arrived", () => {
    const firstSender = { userId: "p", you: false, sent: false };
    const none = trade({ firstSender });
    expect(sideStatus(none, "give")).toBe("youOwe");
    expect(sideStatus(none, "get")).toBe("waitingOnThem");
    const part = trade({
      legs: [leg(), verified({ fromYou: false }), leg({ fromYou: false })],
      firstSender,
    });
    expect(sideStatus(part, "get")).toBe("waitingOnThem");
  });

  test("after you send counts only what you can send", () => {
    const stuck = trade({ legs: [leg({ stuck: true }), leg({ fromYou: false })] });
    expect(sideStatus(stuck, "get")).toBe("waitingOnThem");
    expect(sideStatus(stuck, "give")).toBe("youOwe");
    const one = trade({ legs: [leg({ stuck: true }), leg(), leg({ fromYou: false })] });
    expect(sideStatus(one, "get")).toBe("afterYouSend");
  });

  test("you send first: after you send", () => {
    const t = trade({ firstSender: { userId: "u", you: true, sent: false } });
    expect(sideStatus(t, "get")).toBe("afterYouSend");
  });

  test("a pending copy on either side reads different copy", () => {
    const received = trade({ legs: [verified(), leg({ fromYou: false, substitutes: [copy()] })] });
    expect(sideStatus(received, "get")).toBe("differentCopy");
    const sent = trade({ legs: [leg({ substitutes: [copy()] }), leg({ fromYou: false })] });
    expect(sideStatus(sent, "give")).toBe("differentCopy");
    expect(sideStatus(sent, "get")).toBe("waitingOnThem");
  });

  test("a declined copy is no different copy", () => {
    const t = trade({ legs: [leg({ substitutes: [copy({ status: "declined" })] })] });
    expect(sideStatus(t, "give")).toBe("youOwe");
  });

  test("their side verified while you still owe", () => {
    const t = trade({ legs: [leg(), verified({ fromYou: false })] });
    expect(sideStatus(t, "get")).toBe("verified");
  });

  test("ended: verified, or not sent", () => {
    const done = trade({ status: "completed", legs: [verified(), verified({ fromYou: false })] });
    expect(sideStatus(done, "give")).toBe("verified");
    expect(sideStatus(done, "get")).toBe("verified");
    const cancelled = trade({
      status: "cancelled",
      legs: [leg({ state: "closed" }), leg({ fromYou: false, state: "closed" })],
    });
    expect(sideStatus(cancelled, "give")).toBe("notSent");
    expect(sideStatus(cancelled, "get")).toBe("notSent");
    const failed = trade({
      status: "failed",
      legs: [verified(), leg({ fromYou: false, state: "closed" })],
    });
    expect(sideStatus(failed, "give")).toBe("verified");
    expect(sideStatus(failed, "get")).toBe("notSent");
  });

  test("ended with part of a side verified says nothing of the whole", () => {
    const t = trade({ status: "failed", legs: [verified(), leg({ state: "closed" })] });
    expect(sideStatus(t, "give")).toBeNull();
  });

  test("a side with no objekt has no status", () => {
    const t = trade({ legs: [leg()] });
    expect(sideStatus(t, "get")).toBeNull();
  });
});

describe("sideStatus, a partner who can't trade", () => {
  test("You get waits on them", () => {
    const firstSender = { userId: "p", you: false, sent: false };
    for (const partnerHold of ["letThemFirst", "dontSend"] as const) {
      expect(sideStatus(trade({ partnerHold, firstSender }), "get")).toBe("waitingOnThem");
    }
  });
});

describe("legChip", () => {
  test("a held leg waits, and shows as sent once verified", () => {
    expect(legChip(leg({ hold: true }), false)).toBe("waiting");
    expect(legChip(verified({ hold: true }), false)).toBe("verified");
  });

  test("verified", () => {
    expect(legChip(verified(), false)).toBe("verified");
    expect(legChip(verified(), true)).toBe("verified");
  });

  test("a leg you owe and can send", () => {
    expect(legChip(leg(), false)).toBe("sendThis");
  });

  test("a stuck leg you owe, or one they owe, is waiting", () => {
    expect(legChip(leg({ stuck: true }), false)).toBe("waiting");
    expect(legChip(leg({ fromYou: false }), false)).toBe("waiting");
  });

  test("a pending copy, either way", () => {
    expect(legChip(leg({ substitutes: [copy()] }), false)).toBe("differentCopy");
    expect(legChip(leg({ fromYou: false, substitutes: [copy()] }), false)).toBe("differentCopy");
    expect(legChip(leg({ substitutes: [copy({ status: "declined" })] }), false)).toBe("sendThis");
  });

  test("not sent once the trade ended without it", () => {
    expect(legChip(leg({ state: "closed" }), true)).toBe("notSent");
    expect(legChip(leg(), true)).toBe("notSent");
  });

  test("confirmed, live or ended", () => {
    expect(legChip(confirmed({ fromYou: false }), false)).toBe("confirmed");
    expect(legChip(confirmed(), true)).toBe("confirmed");
  });
});

describe("canMarkReceived", () => {
  test("a waiting leg the viewer receives, while the trade runs", () => {
    expect(canMarkReceived(leg({ fromYou: false }), false)).toBe(true);
    expect(
      canMarkReceived(
        leg({
          fromYou: false,
          away: { at: "2026-10-15T12:00:00.000Z", breaksAt: "2026-10-18T12:00:00.000Z" },
        }),
        false,
      ),
    ).toBe(true);
  });

  test("not the giver's, not once closed, not after the trade ended", () => {
    expect(canMarkReceived(leg(), false)).toBe(false);
    expect(canMarkReceived(verified({ fromYou: false }), false)).toBe(false);
    expect(canMarkReceived(leg({ fromYou: false }), true)).toBe(false);
  });

  test("not while a wrong copy on it waits for an answer", () => {
    expect(canMarkReceived(leg({ fromYou: false, substitutes: [copy()] }), false)).toBe(false);
    const declined = copy({ status: "declined" });
    expect(canMarkReceived(leg({ fromYou: false, substitutes: [declined] }), false)).toBe(true);
  });
});

describe("timeLeft", () => {
  const local = (month: number, day: number, hour: number, minute: number) =>
    new Date(2026, month, day, hour, minute).getTime();

  test("calendar days to the deadline's date, at any hour", () => {
    const end = new Date(local(9, 22, 15, 10)).toISOString();
    expect(timeLeft(end, local(9, 17, 15, 0))).toEqual({ unit: "day", value: 5 });
    expect(timeLeft(end, local(9, 17, 16, 0))).toEqual({ unit: "day", value: 5 });
    expect(timeLeft(end, local(9, 21, 15, 10))).toEqual({ unit: "day", value: 1 });
    expect(timeLeft(end, local(9, 21, 16, 0))).toEqual({ unit: "hour", value: 24 });
  });

  test("across midnight the date decides", () => {
    const end = new Date(local(9, 22, 0, 30)).toISOString();
    expect(timeLeft(end, local(9, 20, 23, 0))).toEqual({ unit: "day", value: 2 });
  });

  test("under a day: hours rounded up, at least 1", () => {
    const now = new Date("2026-10-17T00:00:00.000Z").getTime();
    expect(timeLeft("2026-10-17T05:30:00.000Z", now)).toEqual({ unit: "hour", value: 6 });
    expect(timeLeft("2026-10-17T00:00:10.000Z", now)).toEqual({ unit: "hour", value: 1 });
    expect(timeLeft("2026-10-16T00:00:00.000Z", now)).toEqual({ unit: "hour", value: 1 });
  });
});

describe("nextStep, payment line", () => {
  const topup = (payer: "you" | "them") => ({ amount: "10.00", currency: "USD", payer });

  test("the buyer waits for the objekt and is told to agree on payment", () => {
    const s = step(trade({ legs: [leg({ fromYou: false })], topup: topup("you") }));
    expect(s).toMatchObject({ kind: "theirTurn", pay: "you" });
  });

  test("the seller is about to send and the buyer pays", () => {
    const s = step(trade({ legs: [leg()], topup: topup("them") }));
    expect(s).toMatchObject({ kind: "yourTurn", pay: "them" });
  });

  test("both owe objekts and the viewer also pays", () => {
    const s = step(trade({ topup: topup("you") }));
    expect(s).toMatchObject({ kind: "yourTurn", pay: "you" });
  });

  test("the payee who has sent has nothing to agree on", () => {
    const s = step(trade({ legs: [verified(), leg({ fromYou: false })], topup: topup("them") }));
    expect(s).toMatchObject({ kind: "theirTurn", pay: null });
  });

  test("a banned partner is never someone to agree with", () => {
    const partnerHold = "dontSend" as const;
    const pay = (t: Parameters<typeof trade>[0]) => {
      const s = step(trade({ partnerHold, ...t }));
      return "pay" in s ? s.pay : undefined;
    };
    expect(pay({ legs: [leg({ fromYou: false })], topup: topup("you") })).toBe("dontPay");
    expect(pay({ topup: topup("you") })).toBe("dontPay");
    expect(pay({ topup: topup("them") })).toBeNull();
    expect(pay({ legs: [leg()], topup: topup("them") })).toBe("onlyIfPaid");
    expect(pay({ legs: [leg(), verified({ fromYou: false })], topup: topup("them") })).toBe(
      "onlyIfPaid",
    );
    expect(pay({ legs: [leg()] })).toBeNull();
  });

  test("a trade blocked partner leaves the payment line alone", () => {
    const partnerHold = "letThemFirst" as const;
    expect(step(trade({ partnerHold, topup: topup("you") }))).toMatchObject({ pay: "you" });
    expect(step(trade({ partnerHold, topup: topup("them") }))).toMatchObject({ pay: "them" });
  });

  test("no top-up", () => {
    expect(step(trade())).toMatchObject({ kind: "yourTurn", pay: null });
    expect(step(trade({ legs: [leg({ fromYou: false })] }))).toMatchObject({
      kind: "theirTurn",
      pay: null,
    });
  });
});

describe("different copies on closed and verified legs", () => {
  const copies = () => [copy({ status: "declined" }), copy({ acceptBy: null })];
  const closed = (fromYou: boolean) =>
    leg({ fromYou, open: false, state: "closed", substitutes: copies() });

  test("a closed leg reads Not sent", () => {
    expect(legChip(closed(true), true)).toBe("notSent");
    expect(legChip(closed(false), true)).toBe("notSent");
  });

  test("an ended trade has nothing to decide", () => {
    for (const status of ["failed", "cancelled"] as const) {
      const t = trade({ status, legs: [closed(true), closed(false)] });
      expect(stepKind(t)).toBe(status);
      expect(step(t).primary).toBeNull();
      expect(sideStatus(t, "get")).toBe("notSent");
      expect(canMarkReceived(t.legs[1]!, true)).toBe(false);
    }
  });

  test("a verified leg keeps its chip and asks nothing", () => {
    const done = verified({ fromYou: false, substitutes: copies() });
    expect(legChip(done, false)).toBe("verified");
    expect(legChip(done, true)).toBe("verified");
    expect(stepKind(trade({ legs: [leg(), done] }))).toBe("yourTurn");
  });
});
