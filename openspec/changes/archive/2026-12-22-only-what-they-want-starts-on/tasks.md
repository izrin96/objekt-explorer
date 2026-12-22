# Tasks

Every task ends with `bun run lint`, `bun run typecheck` and `bun run build` passing in `apps/web`.

## 1. What the switch keeps to

- [x] 1.1 Add `GiveMatch` and `giveMatch(gives, rule, postName)` to `apps/web/src/features/offers/builder/post-choice.ts`, as the table in design.md maps them. Add a `giveMatch` block to `post-choice.test.ts` with one case per table row. Assert the returned value, including `locked` on both `post` rows. Verify with `bun test src/features/offers/builder/post-choice.test.ts` in `apps/web`.
- [x] 1.2 Add `matchInput(give, matchOnly)` to `apps/web/src/features/offers/picker-view.ts`, beside `viewInput`. Add cases to `picker-view.test.ts`: with the switch off, every `keep` returns `{ matchOnly: false }` with no `wantList`; `post` returns its `wantList`; `closed` returns `wantedOnly: true`; `all` returns `matchOnly: true` alone. Verify with `bun test src/features/offers/picker-view.test.ts`.
  - Moved in review (2026-12-22): `matchInput`, `giveLocked` and `matchOn` now live in `builder/post-choice.ts` with the other give rules, and their tests in `builder/post-choice.test.ts`. `GiveMatch`'s `all` case is now `every`.

## 2. Picker wiring

- [x] 2.1 In `builder/form.tsx`, work out the post's name once: the want list's name on a Buy post, else `postName ?? postSlug`. Have the give line read it. Pass `give: giveMatch(offerOn.gives, gives, name)` to `OfferPicker`. In `offer-picker.tsx`, replace `PickerRules.wantedOnly`, `wantList` and `closedWants` with `give: GiveMatch`. Verify that typecheck passes with no reference to the old fields left (`rg "closedWants|wantedOnly=" apps/web/src` finds none).
- [x] 2.2 In `offer-picker-grids.tsx`, `MineGrid` takes `give`. It starts the switch on unless `keep` is `"none"`, and forces it on while the match is locked. `PickerGrid` renders no switch when `keep` is `"none"`. In `queries.ts`, `myCandidatesOptions(to, filters, view, fromList, give)` spreads `matchInput(give, filters.matchOnly)` and loses its `wantList` and `closedWants` parameters. Verify with lint, typecheck and build.
- [x] 2.3 Add `offer_picker_mine_none_wanted_post` to `apps/web/messages/en.json` ("You hold nothing on the want list of {post}"), `ko.json` ("{post} 게시물의 희망 목록에 있는 오브젝트를 가지고 있지 않습니다") and `ja.json` (「{post}」の希望リストにあるObjektを所持していません). Run `bun run paraglide:compile`. In `MineGrid`, pass it to `narrowedEmpty` when `keep` is `"post"`, and keep `offer_picker_mine_none_wanted` otherwise. Verify that the three files hold the key and that typecheck passes.

## 3. Checks

- [x] 3.1 Browser pass on the local dev server against the local database, with browser-use in a tab of your own. Wait for hydration before you submit any form. Check each scenario of "Only what they want follows the post", and "Switches start off", "Warning on an open post", "Warning on an open post without a want list", "Counter when every post is open" and "Setting off" in specs/web-trade-offers/spec.md. Also check that a request with the switch off carries no `wantList`, and that the switch reads "Filters 1" at 390 px. Record each result under this task.
  - Pass 2026-12-22, local dev server on `prodcopy`, signed in through one local session row (approved by the owner, deleted after). Partner `@20051117`; counter on offer 27189 from `@juline`. Every `wantList` was checked against the post's `want_list_id`.
  - Starts on (1003768): on, can be turned off, request `matchOnly: true, wantList: "pdy6sIj50"`. Only the post's want list (1004306): `wantList: "NcAkdmgQK"`, a pick from it has no mark. Turned off: `{ matchOnly: false }` with no `wantList`, and on again after reopening.
  - Nothing held: 1003768 and 1000652 read "You hold nothing on the want list of #P-031" and "of extra rare", with Turn off. The closed 1004311 shows the same message without Turn off.
  - Post without a want list (1001517): no switch, `{ matchOnly: false }`, a pick is marked "Not on their Want" as a warning and Send stays enabled. Warning on an open post (1003768, switch off): same. You get's "Only what I want" starts off.
  - Setting off: 1003768 on and unlocked; Offer on to the closed 1004311 locks it with `wantList: "iK7dRMnk7"`; back to 1003768 unlocks it, still on. Counter with every post open: on, unlocked, `matchOnly: true` with no `wantList` or `wantedOnly`. 390 px: "Filters 1", the switch inside Filters.
  - Found: opening the picker on 1001517 before the partner's posts load (1.5 to 2 s after Add appears) sent `matchOnly: true` with no switch shown, so the sender could not undo it. `MineGrid` kept the switch state it started with while `give` was still `all`. Fixed by deriving the switch from `give` (`giveLocked` and `matchOn`, now in `builder/post-choice.ts`).
  - Review fix, rechecked 2026-12-22 with a second approved local session row (deleted after): You give's Add is disabled until the partner's data loads (`side-column.tsx`). On 1004306, 3 loads clicking the moment Add enabled (2.8 to 5.8 s) each sent `matchOnly: true, wantList: "NcAkdmgQK"` first, and no request had `matchOnly: true` without a `wantList`. Clicks on the disabled button opened nothing. On 1001517, 3 loads each sent `matchOnly: false` first, with no switch. The closed post, the counter and You get's Add are unchanged.
- [x] 3.2 Time the You give first page (`offer.candidates`, `side: "mine"`) read-only on production (`PGOPTIONS='-c default_transaction_read_only=on'`). Use a partner with many want-list entries, and time it with the switch on and with it off. Record both numbers under this task. If the switch-on page is much slower, stop and report before deploying.
  - Done 2026-12-22, read-only on production (`default_transaction_read_only` checked as `on` for both databases, Redis pointed at the local Valkey), timed from a laptop over Tailscale, warm round. Sender: a heavy holder (8,194 objekts). Want entries per partner on Trade: median 49, p90 1,650, p99 13,145, max 24,212.
  - Largest partner (24,212 entries, 9 want lists, mostly rule entries): off 947 ms, every want list 1,499 ms, the post's want list (9,197 entries) 1,519 ms. Of the extra ~550 ms, `pickerTagsFor` alone is about 140 ms; the rest is the narrowing over the expanded rule entries.
  - Six partners with 884 to 2,734 entries: off 849 to 1,030 ms, every want list 858 to 1,145 ms, the post's want list 861 to 1,585 ms (one run each).
  - Verdict: not much slower. Switch on costs about the same as off for typical partners, and about +0.6 s for the largest. No stop before deploy.

## 4. Docs

- [x] 4.1 In `design/backlog.md`, cut the "Only what they want" reads every want list and every rule entry down to what this change leaves: the rule-match idea and its open question. Point the entry at this change. Verify that the entry no longer lists the default or the post scope as open.
- [x] 4.2 Check the `AGENTS.md` files of `apps/web` and the root. Neither needs a change. The one trap, that a `wantList` narrows even with `matchOnly` off, is held by `matchInput` and its test. Say so under this task, and verify that `bun run check` passes from the root.
  - Done 2026-12-22: neither `apps/web/AGENTS.md` nor the root `AGENTS.md` changes. The trap (a `wantList` narrows with `matchOnly` off) is held by `matchInput`'s return type and its test, which moved to `builder/post-choice.test.ts` in review. `bun run check` passes, 27 of 27 tasks.

## Workflow follow-up

- Archive `post-offer-rules` before this change. Both modify "Offer builder" and "Builder for a want-only recipient".
- Deploy is manual: pushing to main builds the web image, and the owner deploys it in Dokploy.
