# Tasks

Every task ends with `bun run lint`, `bun run typecheck` and `bun run build` passing in each package it touches (`packages/db`, `packages/api`, `apps/web`).

## 1. Columns

- [x] 1.1 In `packages/db/src/schema.ts`, add nullable `receive_address` (citext, 42) to `offer`, and nullable `receive_a` and `receive_b` (citext, 42) to `trade`, with no default. Generate one migration with `bun run db:generate` in `packages/db` and read the SQL: three `ADD COLUMN` statements and nothing else. Apply it to the local database only with the owner's OK for that action. Never run it against production. Verify lint, typecheck and build pass in `packages/db`.
  - Migration `packages/db/migrations/20261221221639_receive_at_per_trade/` (generated with `--name`, as the recent ones are). Not applied to any database: the local apply still waits on the owner's OK. `packages/db` has no `build` script, so lint and typecheck are its checks.

## 2. Server

- [x] 2.1 Add a pure module in `packages/api/src/lib/` that takes a trade's status, the viewer's user id, its `user_a`/`user_b`, `receive_a`/`receive_b` and the legs' `to_user_id` and `to_addresses`. It returns:
  - the viewer's chosen address and choosable addresses, empty when the trade ended, the viewer gets nothing, or they have fewer than two snapshot addresses;
  - the partner's chosen address;
  - whether an address is choosable for the viewer.

  Add tests that assert the returned values for each spec case: two profiles, one profile, gets nothing, ended, linked after accept, and a choice outside the snapshot. Verify with `bun test` on the new test file in `packages/api`.
  - The module is `lib/offer-receive-at.ts`, so the `lib/offer-*.ts` row of `packages/api/AGENTS.md` already points it at `docs/offers.md`. A stored choice that is not among a party's options reads as no choice, for the viewer and the partner alike. `canReceiveAt` means "among the options", so a party with one profile can't set a choice either.
- [x] 2.2 In `packages/api/src/schemas/offer.ts`, add an optional `receiveAt` address to `createOfferInputSchema`. In `createOffer` (`services/offer/index.ts`), refuse it with a new refusal reason unless it is one of the sender's linked addresses, and store it on the offer. Add the refusal's text in en, ko and ja (`apps/web/messages/*.json`), wired through `refusalText`. Counters use the same path, so check that a counter's row holds only its own input's `receiveAt`. Verify by reading the insert, and lint, typecheck and build in `packages/api` and `apps/web`.
  - The reason is `receive_profile` (BAD_REQUEST), and `setReceiveAt` refuses with it too. Offer refusals are worded in `apps/web/src/features/offers/refusal.ts` (`offerRefusalText`), not `lib/refusal.ts`, so it is wired there as `m.offer_refused_receive_profile()`. The address is lowercased before the check and stored lowercase, as the leg snapshots are.
- [x] 2.3 In `services/offer/accept.ts`, write `receive_a` from the offer's `receive_address` when it is in `fromAddresses`, else null. Leave `receive_b` null. Verify by reading the insert, and lint, typecheck and build in `packages/api`.
  - Read from the offer row accept re-selects under the conversation lock, through `carriedChoice` in the 2.1 module.
- [x] 2.4 Add `setReceiveAt` (input `{ tradeId, address }`) to `packages/api/src/routers/offer.ts`, `authed`, with no `.route` so it stays out of `/api/v1`, and rate-limited with `refuseOverUserLimit("trade-receive-at", userId, 30, 60)`. In its service:
  - take `lockTradeRow` and refuse `trade_ended` unless the trade is in progress;
  - refuse unless the caller is a party and the address is choosable per 2.1;
  - write the caller's column;
  - ping both parties' chat channel through `publishTouched`, with no `writeNotes`.

  Verify the refusals by reading them against the module from 2.1, and lint, typecheck and build in `packages/api`.
  - Built in `services/offer/receive-at.ts`. It first called `publishNotify`, but that sends `notifications_changed`, which the web socket answers with a bell refetch only. It now calls `publishTouched` with the trade's conversation and both parties, as `withdrawCancel` does, so `chat_changed` invalidates the partner's open trade page within seconds.
- [x] 2.5 Add `receiveAt` (`{ chosen, options }` with nicknames) and `partner.receiveAt` (address and nickname, or null) to `TradeView`, filled in `trade-view.ts` from the module in 2.1. Viewer nicknames come from the viewer's `user_address` rows, the partner's from the identities already loaded. Verify lint, typecheck and build in `packages/api`, and that `bun test` passes in `packages/api`.
  - Each option also carries `isDefault`, so the web can start on the default without working it out. Options come default first, then in link order, then any snapshot profile no longer linked (nickname null). When the default was changed after accept to a profile outside the snapshot, no option is the default: start on the first option then. Both fields default in the schema, so older payloads parse. `apps/web/src/features/offers/trade-fixture.ts` gained the two fields to keep the web typecheck green.

## 3. Web

- [x] 3.1 In `next-step-banner.tsx`, make `SendTo` render only `partner.receiveAt` when it is set, and otherwise today's default plus `also`. Verify against specs "Partner with two profiles" and "Partner chose where to receive", and lint, typecheck and build in `apps/web`.
- [x] 3.2 On the trade page, render Receive at at the head of You get (`trade-exchange.tsx`) with the filters' `SingleSelect`, only when `receiveAt.options` has two or more profiles. It starts on `chosen`, else the default. A choice calls `setReceiveAt`, refetches the trade, and shows a toast on refusal. Add the label and its accessible name in en, ko and ja. Verify lint, typecheck and build in `apps/web`.
  - The control is `ReceiveAtSelect` (`features/offers/receive-at-select.tsx`), shared with 3.3. The rules (shown with two or more, start on the choice, else the default, else the first; builder options default first; send only off the default) live in `features/offers/receive-at.ts`, tested. It reads "Receive at · rin.main", the `SingleSelect` format the Offer on control uses, and one key `offer_receive_at` is both its label and accessible name, since `SingleSelect` puts the label in `aria-label`.
  - On the trade page it is its own row under the You get heading row, which is screen-reader only on phones. A choice goes through `useOfferActions`, so success and refusal both refetch the trade (and the chat lists, as every trade action does) and a refusal toasts its text. The select shows the picked profile while the save runs and returns to the saved one on refusal.
- [x] 3.3 In the offer builder, render the same control at the head of the You get column (`builder/side-column.tsx`), fed from the user's linked profiles (the source `SendingAs` reads) and shown only with two or more. Keep its value in the form state, and send `receiveAt` only when it differs from the default profile. Verify lint, typecheck and build in `apps/web`.
  - In the builder it shows even when You get is closed or empty, as the spec states it unconditionally. Changing only Receive at does not count as a draft, so leaving asks no confirmation. After the default, builder options follow `currentUser.profiles` (newest link first), which can differ from the trade page's link order with three or more profiles. `OfferPrefill` has no receiving field, so a counter starts on the default.

## 4. Checks

- [x] 4.1 Run `bun run check` from the root and `oxfmt --check` on the touched files. Both pass.
- [x] 4.2 In a local browser pass against the local database, run each scenario of the four ADDED requirements in `web-verified-trades`, the two in `web-trade-offers`, and the MODIFIED "Next-step banner". The pass needs a two-profile account and a trade in progress; create them only with the owner's OK for that action. Record what passed and what could not be run. Verify the offer send and accept up to the request boundary, and record them as "read-only verified" unless the owner approves real local writes.
  - Run on 2026-12-22 against local `prodcopy`, with the owner's OK for the migration, two session rows and one offer sent and accepted (local trade 8181, new offer 27197 and trade 8185). A before/after snapshot of every touched table compares identical after cleanup. One write went past that OK: wrapping `fetch` to stop a second send didn't hold, because the oRPC client keeps its own reference. That sent offer 27196 on the default profile, which was deleted at once (its stored `receive_address` was NULL).
  - Passed: "Partner chose where to receive"; "Two profiles" and "Chosen in the offer" on the trade page; "One profile" and "Trade ended" (a set on an ended trade is refused with `trade_ended`); "Choose another profile" (keyboard only, no notification row, the partner's open page refetched in about 2 s); "Profile not offered" (400 `receive_profile`, nothing changed); in the builder "Two profiles", "One profile" and "Recipient sees no choice"; "Carried onto the trade"; "Someone else's profile" (refused, nothing written); "Left on the default" on the stored value only. Keyboard works in both selects, and both fit at 390 px. The console shows only ResizeObserver notices.
  - Found and fixed: the card's title still named the partner's default profile ("send … to isbon") while Send to named the chosen one. `yourTurnText` now takes the receiving profile for the title, covered by a new case in `next-step-text.test.ts`. The fix was not rerun in the browser, since that needs another approved trade.
  - Not run: "Partner with two profiles" and "Not chosen yet" (they need the partner's turn with no choice, and 8181's open leg runs the other way); "Gets nothing" and "Linked after accept" (no local data, covered by `offer-receive-at.test.ts`); "Sent to the default anyway" (verification code is untouched); "Unlinked before accept" (covered by `carriedChoice`'s test); "Counter-offer" only up to opening the counter builder.
  - The spec's examples now read "Receive at · rin.main", the way the shared select shows its value.

## 5. Docs

- [x] 5.1 Update `apps/web/docs/offers.md` and `packages/api/docs/offers.md` where they describe Send to or what a trade stores: say that a party's chosen receiving profile narrows Send to but never verification. Then read the root, `apps/web` and `packages/api` `AGENTS.md` files and update any whose conventions, traps or workflow this change alters, or state in the task note that none changed.
  - `packages/api/docs/offers.md` gained a "Receiving profile" section, listed in the Sections column of `packages/api/AGENTS.md` (oxfmt re-padded that table, one word-level change). The root and `apps/web` `AGENTS.md` are unchanged: this change alters no convention, trap or workflow they record.

## Workflow follow-up

- The owner runs migrate in Dokploy before deploying the web that reads the new columns. The worker needs no redeploy.
- Archive after the deploy is confirmed live.
