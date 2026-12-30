# Tasks

Read `design.md` first; it names the decisions. Paths are as there: `api/` is `packages/api/src/`, `list/`, `trade/` and `offers/` are under `apps/web/src/features/`.

**Order.** Groups 1, 2, 3, 5, 6 and 7 are built first, on top of the first step of `name-cancelled-offer-objekt`. Groups 4, 8 and 9 start only once its second step is merged and `main` is merged into this branch. Until then `offers/` and `api/services/offer/` keep today's behaviour and are changed only where they would not compile. Nothing is merged before group 9 is done.

**Databases.** A check that needs a database waits until the owner says which one may be used. Its task stays unticked, with a note of what is done and what is left.

Rules for every task: no `git stash`, use a WIP commit; no write to production, no migration there. Strings go in `en`, `ko` and `ja` together, from the table in design.md, Decision 9.

"Gate" below means `bun run lint`, `bun run typecheck` and, where the package has them, `bun run test` and `bun run build`, all passing in each package the task touched.

## 1. Database

- [x] 1.1 In `packages/db/src/schema.ts`, add `ratioGive` and `ratioGet` to `tradePost`, `askRatioGive` and `askRatioGet` to `offer`, with the checks of Decisions 1 and 7, and widen the three range checks (Decision 4). Generate the migration, then edit it by hand to the lock order and `NOT VALID` checks of the Migration Plan. It fills nothing. Verify: it is numbered after the migration of `name-cancelled-offer-objekt`; generating again finds no difference; gate.
- [x] 1.2 Run it on a scratch copy of the local database, then on `prodcopy`, and note the time of each statement. Verify: every `trade_post` row has two nulls; the checks refuse one column alone, 0, 100, and a ratio beside `ask_count`; the three `VALIDATE CONSTRAINT` statements pass, and a read and a write of `list_entries` in a second session finish while the third runs. *Done 2026-12-30: 13 statements, 27 ms in all, the slowest 5 ms; the three validations take 23, 8 and 122 ms.*
- [x] 1.3 With the old build (`main`) on the migrated scratch database, make a post, set Ratio for all, edit a post and send an offer. Verify: each works, and every post it touched still has two nulls.
- [x] 1.4 Write `apps/worker/src/script/fill-post-ratios.ts` (Decision 2): dry run, `--apply` with a record file, `--undo`. Verify on the scratch database, with one post of each case (have side set, want side set, both, neither, want list closed to swaps, Sell with a want list that has a ratio, Buy, off Trade, want-led Swap, and rows already holding a ratio and 1, 1): the dry run refuses a writable connection and writes nothing; `--apply` fills only the one-sided Swap posts that were null, the right way round; `lists.ratio` is unchanged; a second run changes none; `--undo` clears only rows still holding the filled values. In two sessions, save a ratio on a row while the fill waits for it: the saved one stays. Gate.

## 2. Server: the rules in one place

- [x] 2.1 In `api/schemas/trade-ratio.ts`: the two ranges, `postRatioSchema`, `postRatioOf` and `listRatioInForce` (Decisions 1, 4, 5), and a helper that drops an own 1 with nothing to follow. Remove `TRADE_RATIOS`. Tests: null, 1 and 1, a pair, a Sell row with columns filled, a want lead closed to swaps, a list on and off Trade. Verify: tests and gate.
- [x] 2.2 In `api/schemas/offer-ask.ts`, give the have kind of `PostAsks` its `ratio` and `OfferAsk` the kind `ratio` (Decision 6). Tests, at least: any 2 for 1 with two ordinary picks and Lynn at 2 comes to 3; Lynn alone at 2 comes to 2; 4 for 4 with 8 and with 2; 1 for 2 with 3; 3 for 1 with 4; an own 1; a set with a number, with none, and alone; any-serial copies that agree, differ, and mix own with following; a give with its own ratio, and with its own 1; unreadable Want; nothing picked; a post with no ratio gives every result it gave before. Verify: the old tests pass unchanged but for the new field; gate.

## 3. Server: posts and lists

- [x] 3.1 `savePost`: `savePostInputSchema` takes the optional `ratio` (Decision 3). Absent keeps, a Sell or Buy post stores null, no bump. Carry it through `schemas/trade-post.ts` and `lib/trade-post-save.ts` wherever `openToOffers` is carried, Post again included. Verify: tests of the planner for absent, a pair, 1 and 1, a switch to Sell, and Post again; gate.
- [x] 3.2 The feed (Decision 8, Server): `computePostEntries` keeps an entry's own ratio apart from its list's, the cache key goes to `trade:post:8`, and `assemblePost` and `fullSide` apply the list's only for a post that never said its ratio. The feed post gains `ratio`, documented for `/api/v1`. Tiles with their own ratio come first within their rank. Tests in `trade-feed.test.ts`: following tiles carry none; own ones do; an old both-sided post is as before; a folded tile; the order of match, near match, own ratio and newest, the same in `fullSide`, and unchanged where a list's ratio is on every tile; the sides are always have before want. Verify: tests and gate.
- [x] 3.3 Lists: `toPublicList` gives `ratio` in force and `postRatio`; `writeCopy`, `planCopyInto`, the CSV export and the import take their list ratio from `listRatioInForce`, and `planCopyInto` stops writing the source's Ratio for all on entries. Tests in `list-copy`, `list-csv` and `list-import`: a list in a post with a ratio, with none said, in an old both-sided post, in no post; an import of 1, 20, 100 and blank. Verify: tests and gate.
- [x] 3.4 Update `packages/api/docs/trade.md` and `docs/lists.md`: the two columns and what each value means, the one helper, and why a list's number stays. Verify: `bunx oxfmt --check packages/api/docs` and gate.

## 4. Server: offers

- [x] 4.1 `allowedEntries`, `picker/theirs.ts`, `picker/index.ts` and `picker/shared.ts` read own ratios and the post's: `PartnerPost` gains `ratio`, and a pick's `ratio` is its own or its list's in force. `wantRatiosOf` returns own ratios only, 1 included, for a post with a ratio, and what it does today for others (Decision 6). On a list that hides serials nothing new names a copy. Verify: tests of `offer-entry-ratio`, `offer-per-list`, `offer-prefill` and `wantRatiosOf` for a post with a ratio (by hand, by rule, rules that differ, an own 1, a list ratio that sleeps); gate.
- [x] 4.2 `askAtSend`, `askColumns` and `askView` keep the ratio and return it as `askRatio` (Decision 7), for the recipient only, and nothing in a counter. On a post with a ratio, `askAtSend` reads the Want's ratios whenever something is given, not only when a pick carries one. Verify: tests of `lib/offer-ask` for a sum, a ratio, nothing asked, a counter and a fix of a cancelled offer; on a local copy, picks that all follow the post, given for an objekt with its own ratio on the Want, keep the ratio and no number; gate.
- [x] 4.3 Update `packages/api/docs/offers.md`. Verify: `bunx oxfmt --check packages/api/docs` and gate.

## 5. Web: words, fields and lists

- [x] 5.1 `list/ratio-text.ts` words every ratio from Decision 9 for have, want, rule, one, several, owner and reader, and `ratio-chip.tsx` uses it. Replace `ratio-picker.tsx` with a number field inside its sentence (`NumberField`, `MessageMarkup`), with an accessible name that is the whole sentence. Remove `ratio_me_you` and the strings no longer used. Verify: tests of `ratio-text`; the messages compile in three languages with no unused ratio key; gate.
- [x] 5.2 Set ratio, the rule dialog and Set label's helper take the field. Empty follows, and 1 saves only where there is a ratio to follow. The import message reads 1 to 99. Verify: tests of `import-rows` and `set-label`; gate.
- [x] 5.3 The list page and Edit form (Decision 5): the post's words with a link under the name, no chip on an entry that follows the post, no field for a list on Trade in a Swap post, the field in words for the others. Verify in the local app, as owner and signed out: a list in a post with a ratio, one with none, an old both-sided one, one in a Sell post, one in no post; gate.

## 6. Web: the composer

- [x] 6.1 `RatioLine` above the sides, its state in `composer/page.tsx`, what a save sends, the leave dialog and Save's rule (Decision 3). Remove `ListRatioControl`. Put the fill rule and "is it changed" in a module with tests: a followed list, both lists, typed first, an old one-sided row, an old both-sided row, a removed line, a switch to Sell and back. Verify: tests and gate.
- [x] 6.2 An old post with both sides set, and Wants of a Sell post with a list ratio (Decision 3). The preview and All objekts show chips for own ratios only, and `preview-rules.tsx` takes the new field. Verify in the local app: each case in `web-trade-browse`, Posts from before the one ratio and A Sell post's Wants with a ratio; gate.
- [x] 6.3 Test the time between the web and the fill, on a scratch database with the new web: on one-sided old posts, save a new ratio, remove the ratio, rename only, change Ratio for all from a tab of the old build, and leave one alone. On an old both-sided post, rename only. Then run the fill. Verify: the saved ratio, the removed one (1, 1) and the renamed one (its filled line) are as the owner left them; the tab's change is what the fill stores; the one left alone is filled; the both-sided post is still null.

## 7. Web: Trade

- [x] 7.1 One badge for a post's ratio, `PostRatioBadge`: beside the arrow, under it from `@3xl`, alone under one strip, and at the start of `OfferRuleNote` on Want (Decision 8). `PersonRowSkeleton` keeps its plain arrow. Verify in the local app at 320 px, 390 px, a feed width of exactly 48rem and 1280 px, with 2 for 1 and 99 for 99, in three languages and both themes: no sideways scroll, no taller row on a phone, "+N" in place, and the badge's name read as the words; a test that the owner's number is first; gate.
- [x] 7.2 The post's words under the "+N" sheet's title, own ratios told by their chips alone, and the same order in the strip and the sheet (Decision 8). Verify in the local app: one, a rule alone, two, one on each side, hidden serials, a post with no ratio, an old one-sided and an old both-sided post, and Browse itself; gate.
- [x] 7.3 Update `apps/web/docs/trade.md`, Trade ratio and Post composer. Verify: `bunx oxfmt --check apps/web/docs` and gate.

## 8. Web: offers

- [x] 8.1 `offers/ask-text.ts` words the builder's and the card's lines, and `builder/form.tsx`, `use-held-ask.ts`, `offer-body.tsx`, `candidate-tile.tsx` and `serial-dialog.tsx` take the post's ratio. Verify: tests of `ask-text` for each line of Decision 9 with and without a top-up, and of `post-items`; gate.
- [ ] 8.2 What a give goes for (Decision 6): the chip on You give's tiles in `builder/side-column.tsx` from `wantRatios` and `giveMarks`, and the naming line, with `builderAskText` and `useHeldAsk` holding a line per side. Put which gives carry a chip, and which one is named, in a pure module. Tests: one, two, two copies wanted once and twice, a give that can't be sent, an own 1, rules that differ, a give that follows the post, a post with no ratio, both sides with a ratio, a sale post, a counter with an asked give, an unread Want; and the strings with and without a top-up. Verify in the local app that the chip is read as "3 of theirs for your Xinyu 318Z", and that neither line flickers while the Want is read; gate.
- [ ] 8.3 Verify in the local app, with two local accounts: any 2 for 1 with Lynn at 2 reads 3; an uneven pick reads the post's ratio; the recipient's card reads the same after the owner changes the post; a counter shows none; an offer sent before the migration still reads right; the lines of `name-cancelled-offer-objekt` on the same card are as they were; a fix with an empty You get on a post with a ratio shows that change's text in the box and the ratio under it. Update `apps/web/docs/offers.md`. Gate.

## 9. Whole change

- [ ] 9.1 A screen review of the composer, a Trade row, the post's page, the "+N" sheet, the list page, the Edit form, the offer page and the offer card: at 390 and 1280 px, light and dark, in `en`, `ko` and `ja`, by keyboard and with a screen reader's names. Fix what it finds. Gate.
- [ ] 9.2 `bun run check` and `bun run build` pass at the root, and no `me:you` or `TRADE_RATIOS` is left in the code.
- [ ] 9.3 Update the `AGENTS.md` of each touched package whose conventions or traps changed (`packages/api`, `apps/web`, `apps/worker` for the script, root), or state in the commit that none did.

## Workflow follow-up

- The owner has a native reader look at the Korean and Japanese strings.
- The owner runs the migration, deploys the web, validates the three checks at a quiet time, and at least a day after the web runs the fill: dry run, approval, `--apply`. Then the checks in design.md, After the deploy.
- Archive only after the fill.
- Archive the change after the owner's review.
