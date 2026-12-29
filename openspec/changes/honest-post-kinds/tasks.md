# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build).

## 1. Offer page

- [x] 1.1 In `apps/web/src/features/offers/builder/post-choice.ts`, add the function that picks the You get line for a want post from its tags (design.md, Decision 1). Verify: `post-choice.test.ts` covers WTB, WTT, WTT with WTB, and no tags.
- [x] 1.2 Use it in `form.tsx`, for a partner with a have or sale list on Trade and for one with none, and add the three strings in en, ko and ja. Verify: with a local copy, the line matches each scenario of `specs/web-trade-offers/spec.md`, at 1440 px and 390 px and in all three languages; an offer giving one objekt on a WTT want post is checked up to the request, not sent.

## 2. Alerts

- [x] 2.1 In `apps/worker/src/job/want-alerts/context.ts`, make `swapPair` ask that the other side holds an entry or, on a want list, a rule. Verify on a local copy: the flag is false for a pair with an empty Has, with empty Wants and no rule, and true for one with only a rule and for a full pair.
- [x] 2.2 Add a test to `want-alert-match.test.ts` that a match which waited on Can swap alerts once, with no label, when its list is judged again with `swapPair` false. Verify: it passes, and the tests for a full pair pass unchanged.
- [x] 2.3 Run the job on a local copy through each scenario of `specs/web-notifications/spec.md`, a side emptied while a match waits included. Verify: the alerts, labels and links match, and a second run adds nothing.
- [x] 2.4 Time the read in `loadContext` on production, read-only, before and after, with the lists of one ordinary run and of the busiest recipient. Verify: record both here; the plan reads both new tables through an index.
  - Measured on production on 2026-12-29, read-only, seven alternating runs of each form, median (range):
    - one ordinary run, 60 lists: 2.11 ms (1.52 to 16.71) before, 9.42 ms (2.26 to 34.51) after; 596 and 829 blocks.
    - the busiest recipient, 183 lists: 4.48 ms before, 4.60 ms after; 1671 and 2368 blocks.
    - every waiting list, 2518 lists, an upper bound: 36.74 ms (30.24 to 138.94) before, 120.05 ms (53.15 to 272.14) after; 19811 and 29003 blocks. 151 lists stop being a pair, none becomes one.
    - Plan: an Index Only Scan on `list_entries_list_idx` and on `list_rule_list_idx`.

## 3. Composer

- [x] 3.1 Add the pure module of design.md, Decision 3, with its test. Verify: the test covers every scenario of "Open to other offers stays while a swap post wants nothing", Wants not read yet, a Sell post without swaps, a removal that applies again once Wants fills, and what is sent in each.
- [x] 3.2 Use it in `page.tsx`, `preview.tsx` and `offer-rule-item.tsx`, with the new line in en, ko and ja. Leaving the composer asks first only for a change that still stands. Verify in a browser on a local copy, at 1440 px and 390 px: New post, Edit post and Post again, for Swap and for Sell with and without swaps; focus lands on a control that exists after Remove, after Add and when the item comes back; a screen reader reads the line.

## 4. Close

- [x] 4.1 Update `apps/worker/AGENTS.md` (the paragraph on `swapPair`) to say that an empty side is no side, and say whether another `AGENTS.md` or a doc under `packages/api/docs` changed. Verify: `bun run check` passes.
  - No other `AGENTS.md` changed, and nothing under `packages/api/docs`. `apps/web/docs/trade.md` changed: it describes the composer's rule state. `apps/web/docs/offers.md` changed: it said the builder calls a want post open to swaps only a Buy post.

## Workflow follow-up

- A native reader checks the new ko and ja strings.
- A day after the worker deploy, read-only: how many alerts went to lists whose other side is empty, and Sentry.
- Archive the change once both are live.
