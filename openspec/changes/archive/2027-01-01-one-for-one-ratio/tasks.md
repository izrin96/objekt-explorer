# Tasks

"Gate" is lint, typecheck, tests and build of the touched package. Production is off limits throughout. Saves and sends are tried on a local database only.

## 1. The database

- [x] 1.1 In `packages/db/src/schema.ts`, widen the check `trade_post_ratio_both` as in design.md, Decision 1, with one comment on why 1, null exists. Create one new migration with `bun run db:generate`, and edit it to set `lock_timeout` to 1 s first. Older migrations stay untouched. Verify: on a throwaway local database with every migration run, 1, null is taken; 3, null, null, 1 and 0, null are refused; rows at null, null, 1, 1 and 3, 1 are as before; a second `db:generate` finds nothing to do; gate.

## 2. What is stored and read

- [x] 2.1 In `packages/api/src/schemas/trade-ratio.ts`, `postRatioOf` answers `{ give: 1, get: 1 }` for 1, null, and `"none"` for 1, 1 still; correct the comments of `postRatioSchema` and `postRatioOf`. Verify: `trade-ratio.test.ts` has the four stored forms, 1, null on a Sell and on a Buy post (never said), `listRatioInForce` and `followedRatio` at 1 for 1, and `ownRatioOf(1, { give: 1, get: 1 })` as 1; gate.
- [x] 2.2 `ratio` of `savePostInputSchema` takes `typed?: true`, and `savedRatio` (`lib/trade-post-save.ts`) stores as the table in Decision 2 says. `postRatioSchema` and the public API document do not change. Verify: `trade-post-save.test.ts` has each row of that table, and 1 and 1 without `typed` gives 1, 1; `trade.test.ts` parses an input with and without `typed`; gate.
- [x] 2.3 Add the rows of Decision 7 to `offer-ask.test.ts`, with no change to `offer-ask.ts`. Verify: they pass on the first run.
- [x] 2.4 Correct `packages/api/docs/trade.md` (A post's ratio): the four stored forms, why 1, null, who may write it, and that a save without `typed` is none. Check `docs/lists.md` and `docs/offers.md` for the same. Verify: `grep -rn "1, 1\|1 and 1" packages/api/docs packages/api/src` finds no line that calls a typed 1 for 1 no ratio; format check passes.

## 3. The composer

- [x] 3.1 In `ratio-line.ts`, `ratioToSend` sends `typed: true` with a line and 1 and 1 alone for none, `ratioChanged` tells the two apart, and `offersMeet` and `sideFollows` treat 1 and 1 as any pair. In `ratio-line-item.tsx` the badge shows at 1 and 1. Take out `isNoRatio` from both. Verify: `ratio-line.test.ts` has the cases of Decision 4, its cases that call 1 and 1 none are changed, and Remove ratio on a post with none is still no change; gate.
- [x] 3.2 Look at it in the local app: Add ratio left as it opens, both fields emptied, Remove ratio, Edit post on a post at 1, 1 and on one at 1 for 1, a followed list with a ratio, a post with only Wants, an old post with both sides set; at 390 and 1280 px, light and dark, in three languages, by keyboard. Verify: each reads as its scenario in `specs/web-trade-browse/spec.md`, and the table holds what Decision 2 says after each save.
- [x] 3.3 Correct `apps/web/docs/trade.md`, Trade ratio and Post composer. Verify: `grep -rn "1 and 1" apps/web/docs apps/web/src` finds no line that calls it no ratio; format check passes.

## 4. Whole change

- [x] 4.1 On a local database with two accounts and a post at 1 for 1: an offer of 2 for 3 is refused and Send is off, 3 for 3 is sent, a top-up the sender pays lets 1 for 3 through, a counter below it is sent, and the recipient's card reads as in Decision 6. On a post at 1, 1, 1 for 3 is sent. Verify: `web-trade-offers` scenarios, and the badge and list page read "1:1" and "Any 1 for 1 of yours".
- [x] 4.2 Run the web of the commit before this change on the migrated local database: a post at 1, null shows no badge and refuses no offer; a save there stores 1, 1. Send the old composer's input, 1 and 1 without `typed`, to the new server for a post at 1 for 1. Verify: the post is at 1, 1, and `fill-post-ratios.ts` as a dry run on the local database leaves 1, null rows out.
- [x] 4.3 `bun run check` and `bun run build` pass at the root. Update the `AGENTS.md` of each touched package whose conventions or traps changed, or state in the commit that none did.

## Workflow follow-up

- Review: `deslop`, then `code-reviewer`, `pstack:no-comments` and `ui-reviewer`.
- The owner runs the migration, then deploys the web (design.md, Migration Plan). No worker deploy.
- Notes to change once it is live: `decisions.md` ("A post's own ratio is enforced") and `open.md`.
- Archive the change after the review.
