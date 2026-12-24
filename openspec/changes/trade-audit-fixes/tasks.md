# Tasks

**Read first:** design.md and the specs in this change, then `apps/web/docs/offers.md`, `apps/web/docs/trade.md` and `packages/api/docs/offers.md`. `api/` is `packages/api/src/`, `web/` is `apps/web/src/`, `offers/` is `web/features/offers/`, `trade/` is `web/features/trade/`.

**Rules for every task**

- No commit, push, deploy, migration or database write without the owner's go-ahead for that action. No `git stash`: every worktree shares the stash. Use a WIP commit on a work branch.
- The root `.env` is production. In a new worktree, run `scripts/setup-worktree.sh` first, then `bun run paraglide:compile` in `apps/web`.
- "Checks pass" means `bun run check --filter=<package>` for each package touched, and `bun run build --filter=web` when `apps/web` is touched.
- Tests cover pure modules only, with no database.
- Texts are in design.md, Decision 10. Add or change a key in `en.json`, `ko.json` and `ja.json` in the task that first uses it, and delete keys a task stops using.
- Comment only a non-obvious why.

Groups 2 to 8 do not depend on each other. Group 1 goes first and can ship alone.

## 1. The payment line

- [x] 1.1 Change `offer_next_pay` in the three message files. Verify: `offers/next-step-text.test.ts` or `next-step.test.ts` covers the payer on Your turn and on Their turn, the payee on Your turn, and the payee who has sent everything (no line). Checks pass for `web`.

## 2. Whose transfer was verified

- [x] 2.1 Add optional `sender` to `tradePayloadSchema` (`api/schemas/offer.ts`). `settleNotes` (`api/lib/trade-settle.ts`) takes the givers and sets it on `leg_verified` only (Decision 2). Verify in `trade-settle.test.ts`: only A sent, so A reads "you" and B "partner"; both sent, so neither note has the field; `completed`, `failed` and `cancelled` never have it. Checks pass for `@repo/api`.
- [x] 2.2 `finishSettle` takes `senders` and its callers pass it as the table in Decision 2 says. Verify: a test on the pure step that turns the verifier's recorded legs into givers, with a leg accepted automatically left out. Checks pass for `@repo/api` and `worker`.
- [x] 2.3 `tradeNotificationText` (`offers/format.ts`) picks one of three texts. Verify: a test beside it for "you", "partner" and no field. Update the notes line in `packages/api/docs/notifications.md`. Checks pass for `web`.

## 3. Who a top-up starts with

- [x] 3.1 Drop the `counter` condition and argument from `payerStartOf` (`offers/builder/money.ts`) and its caller (`form.tsx`). Verify in `money.test.ts`: a give and no get on a have post, with and without a want list, on a sale post, and in a counter all start on "to"; a give and a get start on "from"; nothing given starts on "from"; a picked payer stays when an ask is added; a typed amount keeps its payer. Checks pass for `web`.

## 4. The chosen post's copies

- [x] 4.1 Add `perList` to the candidates page type and fill it in `resolveTheirItems` for the whole read (Decision 4), from a pure function beside `api/lib/offer-any-item.ts`. Verify by tests: a collection on one list is absent; #12 on "doubles" and "spares" is shown under both, each with its own ratio, in each list's order; a hidden-serial list has `any` and no `shown` ids; two copies on one hidden list and a third on another give `copies` 2 and 1; copies promised to other trades are taken off as the picker takes them off. Checks pass for `@repo/api`.
- [x] 4.2 Add `offers/builder/post-items.ts` with `itemsOnPost`. Use its result in `form.tsx` for `theirFlags` and `resolveGetAsks`. `postProblem` asks the live item first. Verify in `post-items.test.ts`, `draft.test.ts` and `post-choice.test.ts`, one test per scenario of "Copies and counts of the chosen post" and per new scenario of "Ask for one objekt of a post". Checks pass for `web`.
- [x] 4.3 In `form.tsx`, mark a get pick as `kept` when its id is among the objekts the partner offered in the countered offer (Decision 5). Put the rule in a pure function beside `offers/pick.ts`. Verify by test: removed and picked again from another post counts as kept, and `offerOnOf` then puts the counter on no post. Checks pass for `web`.
- [x] 4.4 Measure `perList` on production, read-only, as `reference_prod_read_timing` describes: time and response size of the whole read for the owner with the most copies on two lists, before and after. Record both numbers here. Verify: the added time is under 50 ms, or the owner has seen the number.
  - Measured 2026-12-25, read-only on production, three pairs of old and new per owner. The runs went over a tunnel, so their spread is wider than the difference.
  - 16,488 copies on two or more lists: median 3,521 ms before, 3,014 ms after, median paired difference +74 ms. Response 2,525 KB before, 3,490 KB after, uncompressed.
  - 13,705 copies: 3,397 ms before, 3,570 ms after, median paired difference +37 ms. Response 2,071 KB before, 2,545 KB after.
  - `perListOf` alone at the largest size: 10.3 ms of CPU. It adds no query.
- [x] 4.5 Update "Offer get sources" in `packages/api/docs/offers.md` and the builder section of `apps/web/docs/offers.md`: what the builder shows for an ask comes from the chosen post's list.

## 5. Post again

- [x] 5.1 `planPost` takes the post being edited as an optional third argument (Decision 6), and `savePostInputSchema` takes `again`, refused together with `replaces`. Verify in `trade-post.test.ts`: a followed Has dropped for a copy gives `off` and `unlink` for "spares" and no `trade_post_list_paired`; without the argument, every existing case is unchanged. Checks pass for `@repo/api`.
- [x] 5.2 `savePost` (`api/services/trade/post.ts`) finds the row by the caller and `again`, on Trade or not, and makes a new post when there is none. Verify in the row planner's tests with the eleven saves Decision 6 lists: the row keeps its id, nothing is inserted, and "spares" gets no row. The description is copied before the old lead is deleted. Checks pass for `@repo/api`.
- [x] 5.3 The composer carries `again` in its search and start (`trade/composer/link.ts`), set by Post again in `trade/my-posts.tsx` and by a list page's post action when the list is in an off-Trade post. `dropNow` keeps the starting sides while it is set. Remove the resend of the name from `kept-row.ts`. Verify in `link.test.ts` and `kept-row.test.ts`: the round trip through the URL; Continue sets no `again`; with both `edit` and `again` in the URL, `edit` wins. Checks pass for `web`.
- [x] 5.4 Update "Trade posts" in `packages/api/docs/trade.md` and the composer section of `apps/web/docs/trade.md`.

## 6. After a trade ends

- [x] 6.1 `trade-view.ts` returns held copies on closed legs, with `acceptBy` on open legs only (Decision 7). Checks pass for `@repo/api`.
- [x] 6.2 The summary line and the failed text pick by what was sent. Verify in `trade-clock.test.ts`, `next-step.test.ts`, `exchange.test.ts` and `next-step-text.test.ts`, with a declined and a pending copy on a closed leg: the arrival row is there with its hash and no deadline row, the chip reads Not sent, nothing counts as to decide, and each of the three summary texts and both failed texts shows in its case. A verified leg with a declined copy keeps its Verified chip. Checks pass for `web`.

## 7. For you under a narrowed selection, and the help

- [x] 7.1 `browse-empty.tsx` shows the new hint in the Any and Mutual cases (Decision 9). Put the choice of hint in a pure function. Verify by tests: narrowed and not; `person` or `slug` set; compared lists with no objekts; a type set, which keeps its button. Checks pass for `web`.
- [x] 7.2 Correct the two help texts. Checks pass for `web`.

## 8. No linked profile

- [x] 8.1 `/link/connect` takes `from`, checked by `isSafeRedirect`, and Success shows Go back first when it is set. Verify by a test on the search schema: a path on this site passes; another site, `//host` and a control character are dropped. Checks pass for `web`.
- [x] 8.2 `useStartGate` takes the action, picks the text and opens `/link/connect` with `from` (Decision 8). Offer callers pass "offer". Checks pass for `web`.
- [x] 8.3 Add the refusal `partner_no_address`, used by `accept.ts`. `offerRefusalText` gets texts for sending and for accepting. Verify in `refusal.test.ts`: both codes when accepting, `no_address` when sending, and chat's text unchanged. Checks pass for `@repo/api` and `web`.

## 9. The whole change

- [x] 9.1 In a browser on a throwaway copy of the database, as an account made in that copy, at 1440 px and 390 px: each scenario of groups 3, 4, 5, 7 and 8, and the trade page of a trade with a declined copy. Record what was seen. On production, look only, up to the request.
  - Seen 2026-12-25 on a throwaway copy, dropped afterwards, signed in as local test accounts, at 1440 px and 390 px, with no sideways scroll:
  - Group 2: the bell showed all three verified texts: yours, theirs, and the neutral one for a note with no sender.
  - Group 3: a Buy post, a have post with a give and no get, and a counter to a request for a price start on the other person paying. Nothing given, or a get added, starts on You pay. A payer picked by hand stayed.
  - Group 4: "spares" gave #141 with its own 1:3 although "doubles" also holds it. Changing Offer on from "doubles" to "spares" kept #141 and changed 1:2 to 1:3. The hidden list read "1 available". After its copy left the list, the pick read "Not on hidden spares" and Send was disabled. In a counter, #141 taken out and picked again from an open post kept the rule that they take only what is on their want lists.
  - Group 5: leaving after a change of kind changed nothing in the database. `#P-001` Swap to Buy, `#P-002` with a copy in place of a followed list, and `#P-003` Buy to Swap following the list that led `#P-004` each kept row, number and name. The hide of `#P-001` stayed and the hide of `#P-004` moved. Two tabs on one post saved into that post.
  - Group 6: a declined copy and a pending one on ended trades showed in both people's Timeline with serial and hash, with no deadline and no Accept. The three summary texts and both failed texts showed in their cases.
  - Group 7: with only one artist selected, For you and Can swap said that only the selected artists are checked.
  - Group 8: Make offer and Offer to buy asked to link a profile to make offers, and Message kept its words. Go back came first after linking and returned to the post; an address on another site gave no Go back. Accepting an offer whose sender had unlinked showed the new refusal with no link button. The link steps ran on stubbed answers in the browser, so a real Cosmo link with a way back was not tested.
- [x] 9.2 `bun run check` and `bun run build --filter=web` pass on the whole repo.
  - 2026-12-25: `check` passed 27 of 27 tasks and the web build succeeded, on the commit before this record.
- [x] 9.3 Check the `AGENTS.md` of `apps/web`, `packages/api` and `apps/worker`: update a trap this change alters, or record here that none changed.
  - `packages/api/AGENTS.md`: the trade row now names `lib/trade-post-save.ts`. Nothing in the `AGENTS.md` of `apps/web` or `apps/worker` changed meaning.
