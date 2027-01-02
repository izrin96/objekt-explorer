import { expect, test } from "bun:test";

import { type Deal, DEAL_STATES, type DealState, NEEDS_YOU_STATES } from "../schemas/chat-deal";
import { mineGroups } from "./mine-groups";

const deal = (kind: Deal["kind"], id: number, state: DealState, until: string | null): Deal => ({
  kind,
  id,
  state,
  until,
  count: null,
  theyFirst: false,
  dontSend: false,
  verified: null,
  total: null,
});

const offer = (id: number, state: DealState | null, until = "2026-11-01T00:00:00Z") => ({
  kind: "offer" as const,
  id,
  at: "2026-10-28T00:00:00Z",
  deal: state && deal("offer", id, state, until),
});

const trade = (id: number, state: DealState | null, at = "2026-10-20T00:00:00Z") => ({
  kind: "trade" as const,
  id,
  at,
  deal: state && deal("trade", id, state, null),
});

const ids = (rows: { id: number }[]) => rows.map((row) => row.id);

test("each state stands in one group", () => {
  const offers = [offer(1, "waitingYou"), offer(2, "waitingThem")];
  const steps = DEAL_STATES.filter((state) => !/^(waiting|completed|failed)/.test(state));
  const groups = mineGroups([...offers, ...steps.map((state, i) => trade(10 + i, state))]);
  const states = (rows: { deal: Deal | null }[]) => rows.map((row) => row.deal?.state);
  expect(new Set(states(groups.needsYou))).toEqual(new Set(NEEDS_YOU_STATES));
  expect(states(groups.waiting)).toEqual(["waitingThem"]);
  expect(states(groups.inProgress)).toEqual(["youAskCancel", "theirTurn", "stuck", "theyDecide"]);
});

test("Needs you lists what ends soonest first", () => {
  const groups = mineGroups([
    offer(1, "waitingYou", "2026-11-03T00:00:00Z"),
    // ends 14 days after it was accepted: Nov 10 and Nov 2
    trade(2, "yourTurn", "2026-10-27T00:00:00Z"),
    trade(3, "yourTurn", "2026-10-19T00:00:00Z"),
  ]);
  expect(ids(groups.needsYou)).toEqual([3, 1, 2]);
});

test("the other groups keep their order", () => {
  const groups = mineGroups([
    offer(1, "waitingThem", "2026-11-03T00:00:00Z"),
    offer(2, "waitingThem", "2026-11-01T00:00:00Z"),
    trade(3, "theirTurn", "2026-10-27T00:00:00Z"),
    trade(4, "theirTurn", "2026-10-19T00:00:00Z"),
  ]);
  expect(ids(groups.waiting)).toEqual([1, 2]);
  expect(ids(groups.inProgress)).toEqual([3, 4]);
});

test("a row whose deal ended between the reads", () => {
  const groups = mineGroups([offer(1, null), trade(2, null)]);
  expect(ids(groups.waiting)).toEqual([]);
  expect(ids(groups.inProgress)).toEqual([2]);
});
