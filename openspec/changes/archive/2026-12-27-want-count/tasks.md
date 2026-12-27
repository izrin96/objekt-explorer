# Tasks

These rules hold for every task:

- **Git.** No task commits, pushes or uses `git stash`. On 2026-12-22 `main` held 2 unpushed commits the owner is keeping back.
- **Production.** The root `.env` is production, and every local run uses `.env.local`. A production read runs only with the owner's go-ahead for that run, with `PGOPTIONS='-c default_transaction_read_only=on'`. Deploys are the owner's.
- **Local data.** Each local test row (a list, an entry, an offer, a trade) needs the owner's approval. A mutation against production is verified up to the request boundary and recorded as "read-only verified".
- **"Checks pass"** means lint, typecheck and build for the touched package:
  - `@repo/api`: `bun run lint --filter=@repo/api`, `bun run typecheck --filter=@repo/api` and `bun run build --filter=web`, which bundles it;
  - `web`: `bun run lint --filter=web`, `bun run typecheck --filter=web` and `bun run build --filter=web`;
  - `worker`: `bun run lint --filter=worker`, `bun run typecheck --filter=worker` and `bun test apps/worker/src/import-boundary.test.ts`.
- **Tests** cover pure modules only, never the database.
- **`.tsx` changes** load `vercel-react-best-practices` first.
- **Comments** state only a non-obvious why.

Read first: this change's `design.md`, `packages/api/docs/lists.md`, `packages/api/docs/offers.md` (Received objekts, The recipient's offer rules), `apps/web/docs/trade.md` (Post composer) and `apps/web/docs/offers.md` (Offer builder).

## 1. The count's rules, pure

- [x] 1.1 In `packages/api/src/schemas/list.ts`, add `WANT_COUNT_MAX = 20`, `setCountInputSchema` (design Decision 3) and the refusals `list_count_list_type` and `list_count_entry` in `LIST_REFUSALS`. Add an optional `tradeId` to `dropReceivedInputSchema`. Verify that a count of 0 or 21, no collection, and 501 collections fail to parse. Checks pass for `@repo/api`.
- [x] 1.2 Add `packages/api/src/lib/want-count.ts` with `countChange`, `fitWants` and `receivedRows` (design Decisions 2, 4 and 6), and `want-count.test.ts` beside it. Checks pass for `@repo/api`. The tests cover:
  - `countChange`: raise, lower (the oldest rows stay), unchanged, above 20 down to 20, a collection with no hand-added row, and an added row copying the highest ratio and the newest `created_at`;
  - `fitWants`: skip on and off, the added row's ratio, a slug sent several times, 19 held plus 3 sent, and more than 20 held already;
  - `receivedRows`: one leg, two legs of one collection, more legs than rows, two lists, two receivers, a row created after the leg verified, and two legs with a row created between them.

## 2. Setting and adding

- [x] 2.1 Add `setEntryCount` to `services/list/entries.ts` and `list.setCount` to `routers/list-utils.ts` (design Decision 3), under the list's `FOR NO KEY UPDATE` lock, with batched inserts and `touchList` after the commit. Verify against local Postgres: 1 to 3, 3 to 1, the same request twice, a collection only a rule wants (refused, nothing written), a have list (refused), and `removeOnReceive`. Checks pass for `@repo/api`.
- [x] 2.2 In `addEntries`, give want lists their own path through `fitWants` inside the insert's transaction, under the same lock, and return `overLimit`. `addToList` passes it on. Other list types keep today's path. Verify against local Postgres: skip on, skip off with a ratio of 2 kept, at 20, and two adds at once ending at 1. Checks pass for `@repo/api`.
- [x] 2.3 In `lib/list-copy.ts`, make `buildCopyRows` in mode `rows` keep at most `WANT_COUNT_MAX` rows of a collection for a want target and count the rest as left out; `planCopy` passes the target's type. Extend `list-copy.test.ts`: counts carried to a want list, 25 rows capped with 5 left out, and a general target uncapped. Checks pass for `@repo/api`.
- [x] 2.4 In `detachRule` (`services/list/rules/index.ts`), lock the list `FOR NO KEY UPDATE` before the rule. Verify against local Postgres that two overlapping rules turned into objekts at once leave each collection wanted once. Checks pass for `@repo/api`.
- [x] 2.5 In `fetchListPreviews` (`services/list/read.ts`), read want lists apart and keep the newest five different collections (design Decision 8), folding in a pure, tested function. Verify against local Postgres that a collection raised from 1 to 6 fills one slot, and that have, sale and general lists return what they did. Checks pass for `@repo/api`.
- [x] 2.6 In `packages/api/docs/lists.md`, add a Want count section: a count is that many hand-added rows, the writers design.md's Goals name, the list lock, and why a raised count copies `created_at`. Verify by reading.

## 3. Deliveries

- [x] 3.1 Rewrite the inside of `removeReceived` in `services/list/received.ts` (design Decision 4): lock the lists, read, `receivedRows`, delete by id. Its name, callers and transaction stay, and it stays clear of Redis and `env.ts`. Verify against local Postgres: a count of 3 after one leg, two legs in one call, and two transactions at once on two trades, which end at 1. Checks pass for `@repo/api` and `worker`.
- [x] 3.2 Give `dropReceived` the optional `tradeId` (design Decision 5): with `always`, lock the trade row first (`lockTradeRow`), flip the switch only where it is off, then lower by the trade's verified legs to the caller, and return `left`. The router refuses a trade the caller is not in as not found. Verify against local Postgres: a count of 3 with one delivered copy ends at 2 with the switch on, the same request again changes nothing, a leg verified in a second transaction at the same moment also lowers the count, and a request without `tradeId` behaves as today. Checks pass for `@repo/api`.
- [x] 3.3 Return `count` from `stillWantedOn` through a subquery of its own (design Decision 5), and add it as an optional field to `wantedOn` in `schemas/offer.ts`. Verify against local Postgres: two verified legs, 3 rows from before them and 1 added since give 4. Checks pass for `@repo/api`.
- [x] 3.4 Update Received objekts in `packages/api/docs/offers.md`: each leg lowers the count by one under the list's lock, the trade row is locked first, and Always is safe to repeat because of the switch flip. Verify by reading.

## 4. The builder's counts

- [x] 4.1 Add the optional `wantCounts` to the candidates page (design Decision 7): `wantListOf` also selects `rule_id`, and `mineCandidates` counts hand-added rows for the page's collections when `giveNarrowing` accepts the list. Put the counting in a pure function and test it: hand-added and rule rows mixed, rule only, a list that is not the partner's, and a list off Trade. Checks pass for `@repo/api`.

## 5. Want list page and dialogs

- [x] 5.1 Add the messages in `apps/web/messages/en.json`, `ko.json` (합니다체) and `ja.json` (full-width ？; 。 as in `en`), and map the two refusals in `lib/refusal.ts`. New messages:
  - Set count: the menu and select-bar label, title, field label, the line for the switch on and for the switch off, saved, failed, and too many selected;
  - the tile's accessible count;
  - "Use Set count to want more" and "{count} over the limit of 20";
  - "They want {count}";
  - the trade page's line with a count, and the message that a count went down;
  - `api_errors_list_count_list_type` and `api_errors_list_count_entry`.

  Reword `list_remove_on_receive_desc` and `trade_composer_remove_on_receive_desc` to point to Set count. Verify that the three files hold the same keys. Checks pass for `web`.
- [x] 5.2 Add `features/list/set-count-dialog.tsx` and `useSetCount` in `features/list/actions.ts` (design Decision 9), and add `count` to `useEntryDialogs`. Save is disabled above 500 collections, with the reason shown. Checks pass for `web`.
- [x] 5.3 In `list-view.tsx` and `use-list-entry-actions.tsx` (design Decision 8): always group a want list, drop its Combine duplicates, hide the `grouped` chip there (`features/filters/use-active-chips.ts`), offer Set count in the menu and the select bar to the owner, select one id per collection, and make the select bar's Remove act on the whole count. Verify in the browser as owner and as visitor, with Compare on, with Show my matches on, with `?grouped=true` in the address, sorted by duplicates, and with Select all, one tile unticked, then Remove. Checks pass for `web`.
- [x] 5.4 In `add-to-list-text.ts`, make `addedToast` name Set count when an add to a want list adds nothing because its collections are already there, and give the reason for `overLimit`. Both callers pass the list's type. Extend `add-to-list-text.test.ts` with a want list, a general list, some added and some skipped, and over the limit. Checks pass for `web`.

## 6. Composer

- [x] 6.1 Add the pure `features/list/want-tiles.ts` (`wantTiles`) with a test: order kept, several rows folded, and the oldest entry leading the tile. Checks pass for `web`.
- [x] 6.2 In `preview.tsx` and `preview-entries.tsx`, draw Wants from `wantTiles` with `ObjektCard`'s `qty`, count "+N" in tiles, and add Set count to the menu. Ratio, Remove and Set count act on every copy. Verify that focus returns to the tile after Set count and moves on after Remove. Checks pass for `web`.
- [x] 6.3 In `all-objekts.tsx`, `use-side-dialogs.tsx` and `tick-tile.tsx`, draw Wants from `wantTiles`, tick and act on whole tiles, count copies, and offer Set count after Set ratio in the column and in Change. Verify at 1280 px and 390 px. Checks pass for `web`.
- [x] 6.4 In `apps/web/docs/trade.md`, Post composer, add that a Wants tile stands for every row of its collection. Verify by reading.

## 7. Trade page and builder

- [x] 7.1 In `still-wanted-lines.ts` and `still-wanted.tsx`, show the count above 1, send `tradeId` with Always, and choose the message from `left`, with none when nothing changed. Extend `still-wanted-lines.test.ts`. Checks pass for `web`.
- [x] 7.2 In `features/offers/queries.ts` and `builder/post-choice.ts`, return the counts from `giveWantedOptions` and add the `overCount` mark to `giveMarks` (design Decision 7). Extend `post-choice.test.ts`: the fourth of four with a count of 3, a count of 1, an asked-for pick first, a rule-only collection, not on their Want beating past the count, and a closed post marking past as a warning. Checks pass for `web`.
- [x] 7.3 In `builder/form.tsx`, show "They want {count}" through `warnOf`, and keep it out of `reasonOf` so it never blocks Send. Verify in the browser on an open post and on a closed one. Checks pass for `web`.
- [x] 7.4 In `apps/web/docs/offers.md`, Offer builder, add that "They want" is a warning at every level and that the server never checks a count. Verify by reading.

## 8. Local proof

- [x] 8.1 Run `bun run check`. It passes.
- [x] 8.2 With approval for the test rows, cover every scenario of the four deltas against the local database, through the dev server and `browser-use` in a tab of its own. Record each with its result in design.md under "As built".
- [x] 8.3 Locally, set 500 collections of one want list on Trade to 20. Time For you, Browse and the builder's matches for a viewer who holds those collections, before and after, with `EXPLAIN (ANALYZE, BUFFERS)` on `candidates.ts`' query. Record both runs and what limits the slower one. If a read takes more than twice as long, stop and tell the owner before any deploy.

## 9. Deploy

- [x] 9.1 With the owner's go-ahead, record a baseline on production, read-only: the matching reads for a heavy want-list user, hand-added want rows, and collections with several rows.
- [x] 9.2 Owner: push, CI, then rebuild and restart the **worker**. Confirm on the VPS that it runs the new image before going on.
  - Deployed 2026-12-24 at 04:26 UTC, `13af304a` confirmed on the server. The old worker stopped cleanly and its log was saved first. The same deploy shipped the serial changes on `main` (`partial-drop-grid`, `cosmo-reads-fit-any-batch`, `cosmo-lookup-limit`).
  - First hour, to 05:26 UTC: no error, warning or restart. 13 alert runs, median 26 s, slowest 101 s, 399 Can swap tests a run, and the queue of unread entries empty after each. The old worker's 97 runs over the 8 hours before had a median of 19 s and a slowest of 190 s.
- [x] 9.3 Owner: deploy the web. Then check, read-only: a want list with several rows shows one tile, its Trade post shows the same number, the builder shows "They want" past it, and Sentry shows no new issue. Verify Set count up to the request boundary, and record it as "read-only verified".
  - Deployed 2026-12-24 at 04:36 UTC. Both containers run the image CI built from `13af304a`, with no restart. In the first 50 minutes, 45,445 requests: six answered 502, all on the page-view tracker `/m/e`, which did the same before the deploy. No new Sentry issue.
  - The want list `AhvWFdv_c`, signed out: 21 tiles, one per collection, 16 of them with a 2, and "37 total". Its Trade post shows the same 21 collections, with "2 copies" on those.
  - Set count, read-only verified: on the owner's own want list the dialog sent `list.setCount` with the list, the collection and count 2. The browser refused the request, and the list was unchanged after a reload. Three real uses in the first 50 minutes were answered with 200.
  - "They want {count}", seen on production 2026-12-27, signed in as the owner, on a live post that wants Atom02 Xinyu 341Z once while the owner holds two. With both picked, the first copy has no mark, the second reads "They want 1" and Send stays enabled; with the first removed, the mark is gone. No offer was sent. Sentry has no new issue since the deploy.
- [ ] 9.4 A week later, with the owner's go-ahead, repeat 9.1's reads for the same three members and compare pages and data size first (design, Production baseline). Report the rows added and the timings.

## 10. Docs

- [x] 10.1 Update `design/backlog.md`: mark "Want more than one copy of a collection" shipped, with a reply for silvinei, and correct its line that a second row means nothing to Trade. Check `packages/api/AGENTS.md`, `apps/web/AGENTS.md` and `apps/worker/AGENTS.md`: add the Want count section to the lists row of `packages/api/AGENTS.md`, and state whether the other two change. Verify by reading.
  - Done 2026-12-24. `packages/api/AGENTS.md` already had the section and `lib/want-count.ts` in its lists row, from the build. `apps/web/AGENTS.md` changes: `features/list/want-tiles.ts` joins the row that points to `docs/trade.md`, where the rule about whole tiles is. `apps/worker/AGENTS.md` does not change: it sends `removeReceived` to Received objekts in `packages/api/docs/offers.md`, which describes the count.

## Workflow follow-up

- Archive this change once the web is live and 9.3 has passed.
- If `whole-post-ratio` starts later, settle there whether copies up to the want count each count toward its N (design Decision 11).
