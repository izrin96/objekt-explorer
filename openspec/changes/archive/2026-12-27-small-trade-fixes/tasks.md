# Tasks

"Checks pass" means lint, typecheck and test for each package touched, and build for `web`; `@repo/api` has no build script. Groups 1 to 4 don't depend on each other, but all edit `apps/web/messages/*.json`.

## 1. The offer page

- [x] 1.1 `packages/api/src/services/offer/picker/`: return `openOffer` on the builder's read of `theirs`, as design.md says, with its type in `shared.ts`. Verify on the local database, read-only: my own open offer, the partner's, an expired one, and no conversation. Checks pass.
  Done 2026-12-27: no conversation and an expired offer give none on the local database; my own and the partner's open offer give theirs in the copy of 5.1.
- [x] 1.2 A pure `openOfferLine` in `features/offers/builder/` (none on a counter), shown above Send in `form.tsx` with View offer, and added to Send's description. Strings in en, ko and ja. Tests: mine, theirs, a counter, none. Verify: the line names the new offer straight after a send, and View offer asks before picks are lost. Checks pass.
  Done 2026-12-27, in the copy: the line names the new offer straight after a send without a reload, a counter and an expired offer show none, Send is described by it, and View offer asks once the user has a pick of their own. As anywhere on the page, picks the page itself added and nobody changed are left without asking.
- [x] 1.3 A pure `mayLeaveEmpty` in `post-choice.ts`, read by `side-column.tsx`. Tests: WTS; WTT; WTT with WTB; WTB; WTS with WTT; a closed post with no want list; no post; tags missing. Checks pass.

## 2. Your posts

- [x] 2.1 `services/trade/feed/mine.ts`: add `empty`, from one statement for all the post's lists on Trade, counting only entries with a collection, as the feed does. Verify on the local database: a post with both sides empty, one side empty, a rule-only side, and `EXPLAIN` using `list_entries_list_idx`. Checks pass.
  Done 2026-12-27: over 670 posts of the 60 people with most, 48 are empty and none disagrees with a count of its entries; the plan uses `list_entries_list_idx`.
- [x] 2.2 `my-posts-summary.ts`: one state for each post, the counts, the default and `ownEmptyKind` from it. Tests: each of the four states, a block over all others, empty over idle, a mix, and the existing cases unchanged.
- [x] 2.3 `my-posts.tsx`: the badge, the line, the reasons for View post and both Copy links, Bump off under a block with its reason reachable by keyboard, and no "Also on Market" there. Strings in en, ko and ja. Checks pass.

## 3. Chat

- [x] 3.1 `services/chat/deal.ts` and `schemas/chat-deal.ts`: `theyFirst`, with the parties read only for the trades that need it. Put the choice of those trades in a pure function in `schemas/chat-deal.ts` or `lib/`. Tests: only one side gives; the partner sent part; the partner sent all; the viewer goes first; a cancel request; a stuck objekt; Needs you unchanged. Verify: for every running trade in the local database, both viewers get the same answer from `readDeals` as from `fetchTrade`. Checks pass.
  Done 2026-12-27: 17 running trades, 34 views, all the same as the trade page; 3 read "They send first".
- [x] 3.2 `features/chat/deal-text.ts`: the row, the strip, and the phone words. Strings in en, ko and ja. Tests in `deal-text.test.ts` for each, with one objekt and several. Checks pass.

## 4. No spec change

- [x] 4.1 `features/objekt/objekt-note.tsx`: `openOnHover`. Verify in a browser: hover opens and leaving closes, a click keeps it open, Enter and Escape work with focus returning, a tap opens it on a touch screen, and a tick in All objekts is not triggered. Checks pass.
  Done 2026-12-27: hover, leave, click, Enter, Escape with focus back and a tap all work, and the card under it doesn't open.
- [x] 4.2 Add `otp-field` as `components/ui/README.md` says, and use it in `connect-dialog.tsx`. Verify in a browser with the flow's state faked locally, never against Cosmo: focus on opening, typing, paste of "42", Backspace, "4a" gives "4", read-only with focus while sending, red after a wrong code, the label read out, and Connect sends the same number as before. Checks pass, the structure test included.
  Done 2026-12-27, with the answers faked in the page and the real calls blocked: every case above, and "07" sends 7.

## 5. Proof

- [x] 5.1 **Needs the owner's OK: a throwaway copy of the local database.** With two test accounts: replace my own offer, counter theirs from the Trade row, empty a post, block an account, and a trade where each goes first. Verify each scenario of the specs, then drop the copy.
  Done 2026-12-27 in a throwaway copy, dropped after. One fix came of it: while the post loads, an empty side reads only "Nothing yet."; it showed the longer line for a moment on every post.
- [x] 5.2 In the same copy, look at 1440 px, 390 px and 360 px in en, ko and ja, in light and dark: the offer page, Your posts, the Inbox row and the strip. Verify: nothing is cut that the specs say fits, and no sideways scroll.
  Done 2026-12-27: the English desktop views, Your posts and the offer page at 360 and 390 px in ko and ja, the Inbox row and the strip at 360 px in all three languages, light and dark between them. No sideways scroll. "They send first" fits whole at 360 px beside a four-digit trade number. "Waiting for them", from before this change, is 8 px too wide there and is cut.
- [x] 5.3 **Needs the owner's OK: a production read.** With `PGOPTIONS='-c default_transaction_read_only=on'` and a statement timeout, time `readDeals` for the fullest Inbox and `fetchMyPosts` for the owner with most posts, old and new in turns. Verify: a table in this file, with no user id. If either is over 10% slower, stop and report.
  Measured 2026-12-27, read-only, load about 3 on the server. The times are the ones Postgres gives for planning and running each statement, since a round trip from the laptop takes 95 ms. Old and new gave the same answers in every round, apart from the new fields.

  | Read | Old | New | Difference |
  | --- | --- | --- | --- |
  | `readDeals`, no trade that may wait for the partner (2 people, 45 rounds) | 7.8 and 4.4 ms | 5.7 and 4.3 ms | none; the statement is as fast |
  | `readDeals`, one such trade, both records cached (40 rounds) | 8.2 ms | 9.0 ms | +9%, of which the added statement is 0.16 ms |
  | `readDeals`, one such trade, records not cached | 8.2 ms | 21.1 ms | +12.9 ms, over the 10% limit |
  | `fetchMyPosts`, 30 posts, 35 posts, and 33,675 entries | 73 to 157 ms | adds one statement of 0.4 to 0.6 ms | under 1% |

  The case over the limit is `computeReputation`, which the trade page runs too and which stays cached for 10 minutes. On that day 14 people could meet it: 7 of the 38 running trades had both sides still owing. All statements of that person's Inbox page add up to about 71 ms. The owner accepted it on 2026-12-27.
- [x] 5.4 Review against the spec and the repo's standards, and ask the owner to start `/pstack:no-comments`. Verify: findings are fixed or listed in design.md.
  Done 2026-12-27. Fixed: `theyFirst` defaults to false, so a message sent by the build before it keeps the row's deal line; the shorter hints also show when the partner's posts can't be read; `openOfferOf` uses `openOffersWhere`; a test for a counter and for no offer. The owner's person page reads the same states, so its spec joins this change and its hint no longer says "listed". Left as it is: `ReasonButton` repeats part of `NoProfileOffer` in `trade-actions.tsx`, and joining them would touch buttons outside this change.
- [x] 5.5 Docs, last. `packages/api/docs/chat.md` (Chat: deals): `theyFirst`, and why Needs you ignores it. `packages/api/docs/offers.md`: `openOffer`. State here whether any `AGENTS.md` changed. Verify: `bun run check` and both builds pass.
  Done 2026-12-27. No `AGENTS.md` changed.

## Workflow follow-up

- Live since 2026-12-27 12:06 UTC: web only, `6fbb853a`. Seen on production, looking only: the hints on a WTT and a WTS post, the note on hover, and Your posts with a listed post. No case of the open-offer line, Nothing left, Hidden or They send first was there to see, and the code boxes were left closed, since they start a real Cosmo sign-in. No error in the logs or Sentry in the first minutes.
- B5, B6, B8, the C4 leftover, the note and the code input left `design/backlog.md` the same day.
- Still owed: a native reader checks the new ko and ja strings, and `trade_own_empty_hint`, whose words changed.
