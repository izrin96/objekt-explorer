# Tasks

Each task ends with lint, typecheck and build passing for `apps/web`, the only package touched. Production is read-only: no task writes to it. Do not add a changelog entry unless the owner asks. Never use `git stash`; use a WIP commit.

Each string of design.md, Decision 13, is added in en, ko and ja by the task that first uses it, and an old string goes with its last use: the structure test fails on one nobody uses.

## 1. Counts and address

- [x] 1.1 In `features/profile/progress/shape-progress.ts`, add `memberRows`, `memberTable`, `heldBySeason` and the percent helper (design.md, Decisions 1 and 2), beside the old functions for now. Verify: a new `shape-progress.test.ts` covers an objekt of three members, three copies of one collection, a counted row with `copies`, Welcome and Zero, an unobtainable one held and not held, a cell of only unobtainable ones, a member with nothing in scope, a former member picked and not picked, equal percents, 2,999 of 3,000, 23 of 40 (57.5) and 29 of 50 (58 as a whole number), a total of 0, and that a table's total equals its member's row and the seasons add up to the copies held.
- [x] 1.2 Add `progress/search-schema.ts` with `progressSearchSchema` and the hook that writes `open` and `cell`, and the pure `progress/open-view.ts` (Decision 3). Verify: `open-view.test.ts` covers each scenario of "Open member and cell on the address", "An address that names something not shown" and "Member filter narrows the list", plus another letter case and a `cell` with no hyphen.

## 2. The Progress page

- [x] 2.1 Rewrite `progress-view.tsx` on `memberRows`: the member list with its row as a button or plain text, bar, numbers, caret and narrow layout (Decisions 5, 8, 9), and validate `routes/@{$nickname}/progress.tsx` with `progressSearchSchema`. A press writes `open`; the table comes in 2.2. `member-progress-chart.tsx` stays until 3.1, since Statistics uses it. Verify on a local copy: "Best first", "A member with nothing in scope", "Several picked" and "Nothing to measure"; bars start and end on the same lines, and SeoYeon with 1,234 held is not cut at 390 px or 1440 px, in en, ko and ja.
- [ ] 2.2 Build the season and class table under the open row, with its Total column and row, sticky season names, cells and dashes (Decisions 7, 9, 10), and keep the pressed row in place and bring a shared link to its open row (Decision 4). Verify on a local copy: each scenario of "A shared link scrolls to the open member", the first two as a first page load, and a reload after scrolling; "One open member", "One picked", "Table cell" and both scenarios of "Progress on a phone", with the heading gaps measured; the row's `top` before and after opening another member differs by at most 1 px, in Chrome and in Safari.
- [x] 2.3 Build the open cell: heading, count, Missing only (`PickerSwitch`), cards and the "Nothing missing here." line, taking the card code from `class-card.tsx`, which goes. Verify on a local copy: the scenarios of "Objekts of a cell", "Missing only", "Shared link" and "Back"; a card's Add to list and the drawer work as before for a signed-in viewer.
- [x] 2.4 Make Overall the first row of the member list and build "Objekts held by season". Remove `best`, `closest` and the old functions of `shape-progress.ts` that nothing uses any more. Verify: "One season" and "Two seasons" on a local copy, and the season counts add up to objekts held.
- [ ] 2.5 Change `progress-skeleton.tsx` to the new shape: the Overall row, then thin rows (now `MemberListSkeleton` in `member-list.tsx`). Verify: with the network slowed, the list does not jump when the data arrives, and the structure test "the profile skeleton reaches neither the charts nor the objekt drawer" passes.
- [x] 2.6 Let the Overall row open into "By season" and "By class". Verify: the scenarios of "Overall by season and by class" on a local copy, and nothing overflows at 390 px.
- [x] 2.7 Move the held counts into "By season" (`withHeld`) and remove the "Objekts held by season" section. Verify: "Held by season in Overall" on a local copy, the held counts add up to the Overall row, and nothing overflows at 320 and 390 px.

## 3. Statistics goes

- [x] 3.1 Turn `routes/@{$nickname}/stats.tsx` into the redirect (Decision 12), take Statistics out of `profile-tabs.tsx`, `profile-pending.tsx`, `tab-route.ts` and `LONG_TAIL`, and delete `features/profile/stats/`, `member-progress-chart.tsx` and what is left of the old functions and strings. Keep `recharts` and `components/ui/chart.tsx`, which Market and the staff tracking page use. Verify: each scenario of "Old Statistics links", once as a first page load and once from inside the app; Back skips the old address; `bun run check` passes; Market's price history still draws.

## 4. Check the whole

- [x] 4.1 On a local copy, reading production's indexer read-only, walk the rest of the spec: a profile at a checkpoint with a cell open, the Spin address, an address that holds nothing, `class=Welcome`, several members picked, and all artists at once. Verify: each matches the spec, and with no filter objekts held equals "objekts owned" in the header.
- [ ] 4.2 Check keyboard and screen reader use against "Progress by keyboard and screen reader": the names in the accessibility tree, focus after each press, dashes passed by. Verify also at 200% zoom, with reduced motion, and in light and dark, where JiWoo's yellow bar can be seen on white. Show the owner a screenshot at 1440 px and 390 px.
- [x] 4.3 In `openspec/specs/web-profile/spec.md`, change the Purpose line from "its trades, collection progress and statistics" to "its trades and collection progress". State which `AGENTS.md` files changed: none is expected, since no convention, trap or workflow changes. Verify: `bun run check` and `openspec validate combine-progress-and-stats --strict` pass.

## Workflow follow-up

- A native reader checks the ko and ja strings.
- Do the checks under "After the deploy" in design.md.
- Ask the owner whether this gets a changelog entry.
