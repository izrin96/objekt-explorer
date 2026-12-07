# Design

## Context

Motivation: proposal.md, Why. Verified in the code at `main` `f92b1779`:

| Fact | Where |
| --- | --- |
| The builder reads the partner's whole You get list once: `offer.candidates`, side `theirs`, no `offset` (`theirCandidatesOptions`, `staleTime` 30 s), which returns the items plus `lists`, `wantLists`, `posts` and `partnerRules`; the builder keys it by pick (`theirFlags`) | `services/offer/picker/index.ts:58-104`, `apps/web/src/features/offers/queries.ts:48-53`, `builder/form.tsx:129`, `:161` |
| The picker's grid pages are the same resolve with `fromList` (the post under Offer on) and an `offset`: the hot scroll read | `services/offer/picker/theirs.ts:321-373`, `queries.ts:56-` |
| Both resolve through `resolveTheirItems`, whose only entries read is `allowedEntries`: list id and slug, collection, objekt, `hide_serial`, type and ratios. No price, QYOP or currency | `theirs.ts:63-198`, `services/offer/core.ts:338-386` |
| `CandidateItem` has no price; a have list's `ratio` is the one per-entry value it carries, copied onto the pick by `toPick` and shown by `RatioChip` on the tile, the serial dialog's rows and the pick | `schemas/offer.ts:283-310`, `features/offers/pick.ts:38-53`, `copy-groups.ts:9-61`, `candidate-tile.tsx:208`, `serial-dialog.tsx:195-317`, `builder/side-column.tsx:211` |
| The whole list keeps a copy once, under the first list (by list id) that names it (`seen`), so an item's list, and anything read from its entry, is that first list's even when Offer on names another | `theirs.ts:111-145` |
| A pick under You get shows its art, collection code and serial (or "×N" and the any-copy count), its open-offer warning and, from a have list, the ratio chip | `builder/side-column.tsx:22-40`, `:180-231` |
| The top-up is closed until "Add a money top-up". Amount: a number field, two decimals at most. Currency: a select over USD and the rate table (`useCurrency().codes`), defaulting to the viewer's preferred currency (`topupValue`). Payer: the sender by default; a near sale or buy opens it with a payer and no amount (`topupForNear`) | `builder/topup.tsx`, `builder/draft.ts:38-105`, `features/settings/use-currency.ts` |
| Sent only while open with an amount (`offerInput`); the server takes an amount above 0, at most `TOPUP_MAX`, in whole cents, in a code of `currency_rates` (uppercased, not alias-mapped) | `builder/draft.ts:108-128`, `lib/offer-rules.ts:125-136` |
| Stored as `offer.topup_amount numeric(12,2)`, `topup_currency varchar(10)`, `topup_payer 'from'|'to'`, all three or none (CHECKs) | `packages/db/src/schema.ts:502-504`, `:552-557` |
| Shown to each person with the payer turned to "you" or "them": the card's "+ {amount} paid by you · paid outside, not verified", and the summary line on My trades and notices | `services/offer/view.ts:136-145`, `features/offers/mono.tsx:19-28`, `format.ts:51-67` |
| Prices: `list_entries.price real` and `is_qyop boolean` per entry; `lists.currency varchar(10)` per list. Sellers type any three letters (`CURRENCY_RE`), so a code may be an alias (`WON`, `NTD`, mapped by `normalizeCurrency`) or have no rate at all | `schema.ts:100`, `:195-196`, `features/trade/composer/side-draft.ts:23`, `packages/lib/src/currency.ts` |
| Market shows a listing in the seller's currency, with "≈" and the viewer's currency beside it when they differ; it counts one seller's copy listed in several sale lists once, at the cheapest (`cheapestOfCopy`), never merging hide-serial listings, and shows a hide-serial listing's price with no serial | `features/objekt/drawer/market-listing.ts:67-81`, `market-row.tsx:62-77`, `services/market/aggregate.ts:88-108`, `services/market/listings.ts:100-124` |
| A post's "+N" sheet already shows every sale price of a post on Trade to any viewer, per stack: one price, a range, QYOP, else "No price", muted (`stackAsk` on the server, `stackPriceText` on the web) | `lib/trade-feed.ts:259-279`, `services/trade/feed/sides.ts:48`, `features/trade/stack-price.ts` |
| Every ask of an offer comes from one have or sale list on Trade (`onePostVerdict`); a counter's kept objekts are exempt and carry no list | `docs/offers.md` (Offer get sources), `web-trade-offers` One post per offer |
| `web-trade-offers` When no matches are added: "No top-up SHALL be added for a match through a sale list: the sender sets one." | `openspec/specs/web-trade-offers/spec.md:702` |

What the backlog entry had right and wrong:

- Right: Market shows prices, the builder does not, the picker's read carries none, and the top-up is typed by hand.
- Missing: the top-up's currency starts at the viewer's own currency, not the list's; a list's currency may be one the top-up cannot take; the whole list keeps a copy under one list only, so a price cannot simply ride on each item as the ratio does (Decision 1); and an existing requirement forbids a top-up filled for sale matches, which "the top-up starts at that total" would reverse (Open Question 1).
- One currency per offer is already true: one post per offer means one list, and a sale list has one currency. Only a counter's kept objekts sit outside it, and they take a price only where that list lists them.

## Goals / Non-Goals

**Goals:** the price of every You get pick and picker tile on a sale post, read with no new database round trip and no change to the scroll pages; one total the sender can turn into the top-up in one press; nothing new on have posts, Buy posts, You give or the offer card; no copy of a hide-serial list ever tied to a price; one deploy.

**Non-Goals:** checking the amount on the server; storing what the seller asked; prices on You give; seller notes; changing Market's own figures.

## Decisions

### 1. Prices ride on the whole You get list, as one map per sale list

| Option | Why not |
| --- | --- |
| A `price` on each `CandidateItem`, as `ratio` | the whole list keeps a copy under its first list, so a copy on two sale lists would show the first list's price after Offer on moves to the second; and the scroll pages would have to carry it too |
| A new procedure for prices | one more request and one more read of the same entries |
| **`salePrices` on the whole list only** | none: `resolveTheirItems` already reads every entry and every held copy it needs; three columns and an in-memory fold add no statement |

Shape, in `schemas/offer.ts` beside `CandidateItem`, so the web imports it:

```ts
/** listed with no price: null; QYOP: "qyop" */
export type EntryAsk = number | "qyop" | null;
/** what the copies an any ask can take ask, as a post's "+N" sheet folds a stack */
export type CollectionAsk = { price?: { min: number; max: number }; qyop?: true; unpriced?: true };
export type SalePrices = Record<string /* list slug */, {
  currency: string; // as the seller typed it
  objekts: Record<string, EntryAsk>; // lists that show serials only
  any: Record<string, CollectionAsk>; // by collection slug
}>;
```

`CandidatesPage.salePrices?: SalePrices`, set only by `sidePage`'s whole-list branch (`picker/index.ts:94-98`). `theirPickerPage`, `offer.suggest` and `createOffer` compute nothing new.

**Built by** the pure `saleAsksOf(entries, held)` in new `packages/api/src/lib/offer-sale-asks.ts` (tested), called at the end of `resolveTheirItems` when asked (`{ withPrices: true }`), after its third batch:

- `entries`: `allowedEntries` rows, which gain `price`, `isQyop` and the list's `currency`. An entry carries an ask only on a sale list with a currency, as the "+N" sheet shows prices only "on a sale list with a currency" (`web-trade-browse`).
- `held`: every copy the resolve read at the partner's linked addresses (`tokens` held there, and `copies`), each with `spare` (transferable and not reserved), the same test `spareIds` uses (`theirs.ts:104-109`).
- Per sale list, `objekts`: on a list that shows serials, each entry naming a copy gives that copy its ask, and each held copy of a collection the list names whole takes that entry's ask, a named entry winning. A hide-serial list adds nothing here.
- Per sale list and collection, `any`: the spare held copies inside that list's own any-copy scope (`anyCopyScope` over that list's entries alone, so a whole-collection entry on another list does not widen it), each asking its entry on this list by raw `objektId`, else the list's whole-collection entry, folded as `stackAsk` folds plus `unpriced`. A collection with no spare copy in scope is left out, as its any item is.

**Read by** the builder through one pure function, `askOf(prices, pick)` (Decision 3): a pick by serial reads `objekts[objektId]`, an any pick `any[collectionSlug]`, both on the list under Offer on. Every pick source (the picker, a row's matches, a Market listing, a near match, a counter's kept objekts) goes through it, so none needs its own path.

### 2. Privacy and authority

- **Visible already.** Prices come only from `askableOnTrade` sale lists (bound, on Trade), whose prices the post's "+N" sheet shows to any viewer (`trade.sideItems`). A blocked or trade-blocked partner never reaches this: `offerCandidates` refuses the theirs side first (`picker/index.ts:72-75`).
- **Hidden serials.** A hide-serial list never enters `objekts`, so no objekt id or serial is keyed to a price; `any` holds only a range and flags per collection. Market already lists each hide-serial listing's price with no serial, and the "+N" sheet shows the stack's range, so a range per collection tells nothing new. A list that shows serials already shows each copy beside its price.
- **The post's price, not Market's.** The builder shows the price on the list under Offer on. Market shows one seller's copy once, at its cheapest of several lists; an offer is on one post, and that post's price is what the seller asked there. Opened from a Market listing, Offer on opens on that listing's list, so the price the sender clicked is the one they see.
- **Nothing to trust.** The client sends no price and the server checks none: the top-up stays what it is today, an amount the sender types and the server takes as unverified.

### 3. The total and the button live in one pure web module

New `apps/web/src/features/offers/asking-total.ts`, beside `asking-total.test.ts`, no JSX:

- `askOf(prices: SalePrices[string] | undefined, pick)`: the pick's ask as a `CollectionAsk` (a single `EntryAsk` becomes `{ price: { min: p, max: p } }`, `{ qyop: true }` or `{ unpriced: true }`), or `null` when the list does not list it. Also used for picker items, so the tile, the serial dialog and the pick read one rule.
- `groupAsk(asks)`: a picker tile's ask, folding its items' asks; a tile shows it through `stackPriceText` as the "+N" sheet does.
- `askingTotal(picks, prices, sendable)`: `{ amount, counted, count, currency } | null`. A pick counts when sendable and its ask is one amount (`min === max`, no `qyop`, no `unpriced`), times `countOf(pick)`. Sums whole cents (`Math.round(price * 100)`), since `real` holds 4.99 as 4.98999977. `null` when nothing counts.
- `totalTopupCode(currency, codes)`: `normalizeCurrency(currency)` when it is in `codes` (the top-up's options), else `null`.
- `canOfferTotal(total, topup, codes)`: a code exists, `amount <= TOPUP_MAX`, and the top-up does not already hold that amount, code and payer `from`.
- `topupFromTotal(t: TopupState, total, code)`: `on: true`, `amount`, `chosenCurrency: code`, `payer: "from"`, `touched: true`, `near: null`.

`TopupState` is unchanged. A button-filled amount is the sender's own, so the existing rules already treat it right: leaving asks first (`holdsDraft`), and Remove matches leaves it (`topupWithoutNear` takes only a near top-up with no amount).

### 4. Where it shows

| Place | Today | Adds | Through |
| --- | --- | --- | --- |
| Picker tile (`candidate-tile.tsx`) | art, label, line, ratio chip | the group's price caption | `TheirsGrid` (`offer-picker-grids.tsx:332`) reads `salePrices` from the cached whole-list query (`theirCandidatesOptions(to)`, the builder's own) and the post's slug it already gets (`rules.post`); `groupItems` (`copy-groups.ts`) takes an optional `askOf` and sets `CopyGroup.ask` as it sets `ratio` |
| Serial dialog (`serial-dialog.tsx`) | rows, Any serial, ratio | each row's and Any serial's price; the header's when the tile has one | `CopyGroup.ask` and `askOf` per row |
| You get's cards (`builder/side-column.tsx`) | art, serial, notes, ratio chip | a price line, muted for "No price" | `ObjektTile`'s `notes` (`TileNote`), first line |
| Under You get's grid | nothing | the total line, "≈" converted total, the button | `SideColumn` gets an optional `total` slot; `BuilderForm` fills it from `askingTotal` and `useCurrency().formatConverted` (Market's "≈" form, `market-row.tsx:74-76`) |

- **Reuse.** `stackPriceText` moves from `features/trade/stack-price.ts` to `features/list/list-price.ts` with its test, its type widened to `{ price?: { min: number; max: number }; qyop?: boolean }`; `side-items-sheet.tsx` imports it from there. The feature order is list < offers < trade, so the builder cannot import it from `features/trade/`.
- **Type.** Prices are the sans with proportional figures, as the "+N" sheet and `apps/web/AGENTS.md` (Look) set them. `web-trade-offers` Objekt data in monospace names "top-up amounts" for the card; the total is a price, not a top-up, so it stays sans.
- **No new component.** The total line is a `<p>` and an outline `Button size="sm"` inside `SideColumn`; the price caption is a `TileNote`.

### 5. Round trips and the hot read

- `allowedEntries` selects three more columns from rows it already reads (`list_entries.price`, `is_qyop`, the joined `lists.currency`). The plan does not change; `createOffer` (`services/offer/index.ts:142`) and `suggestOffer` read them too and ignore them, which costs less than a second variant of the read.
- `saleAsksOf` runs in memory after `resolveTheirItems`' third batch, only for the whole list: no added statement and no sequential trip (`packages/api/AGENTS.md`, Round trips).
- The scroll pages (`theirPickerPage`, 120 calls a minute a user) do no new work and return what they return today.
- The response grows by one number per listed copy of a sale list on Trade, about the size of the items it already returns. Task 1.1 reads the largest such seller on production before deploy. No query is rewritten, so the owner's timing gate for rewritten hot reads (set after the 2026-11-21 incident) does not strictly apply; task 1.1 still times `allowedEntries` with the three columns for that seller, read-only, if the owner approves.

### 6. `/rpc` and open tabs

- No input changes: a tab from before sends the same `offer.candidates` input and gets the same fields, plus `salePrices`, which it ignores.
- `offer.candidates` has no `.output()` schema; `CandidatesPage` is a type, so the field passes through as is. A builder reading a page without it shows no prices and no total.
- `offer.create` is untouched. Nothing reaches `/api/v1`: `offer` is mounted on `/rpc` only.

### 7. Strings

New keys in `apps/web/messages/{en,ko,ja}.json` (ko 합니다체 for sentences; ja full-width `：`, `（）`, `。` where English ends on a period). "QYOP" and "No price" reuse `list_manage_objekt_set_price_qyop` and `list_price_none` through `stackPriceText`; "≈" is drawn as Market draws it, not a message.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_price_total` | Asking total: {amount} | 판매가 합계: {amount} | 販売価格の合計：{amount} |
| `offer_price_total_partial` | Asking total for {counted} of {count}: {amount} | {count}개 중 {counted}개 판매가 합계: {amount} | {count}点中{counted}点の販売価格の合計：{amount} |
| `offer_price_total_left_out` | QYOP and No price objekts aren't added, nor any serial whose copies ask different prices. | 가격 제시·가격 없음 오브젝트와 사본마다 가격이 다른 아무 시리얼은 합계에 넣지 않습니다. | 応相談・価格なしのObjektと、コピーごとに価格が違う任意のシリアルは合計に含めません。 |
| `offer_price_offer_total` | Offer {amount} | {amount} 제안 | {amount}を提示 |
| `offer_price_offer_total_label` | Set the top-up to {amount}, paid by you | 추가 금액을 {amount}(내가 지불)로 설정 | 上乗せを{amount}（あなたが支払い）に設定 |

`offer_price_total_left_out` shows under the partial line only. The Discord format, the CSV export and the changelog are untouched.

## Risks / Trade-offs

- [The seller changes a price while the builder is open] → the builder shows what it read (30 s `staleTime`, no refetch while open). The total is information; the seller sees the amount on the card and can counter.
- [A stack mixes priced and unpriced copies] → its caption shows the priced range, as the "+N" sheet does, while the total leaves an any pick over it out. Rare (a hide-serial sale list with some copies unpriced); the left-out line explains it.
- [A copy on two of the partner's sale lists] → the builder shows the price of the list under Offer on, which may differ from Market's cheapest. Intended (Decision 2); a start from Market opens on the listing's own list.
- [A list's currency has no rate] → the total shows in that code, with no "≈" and no button; the sender types the top-up as today.
- [Large sellers] → the whole list grows; task 1.1 sizes it, and the scroll pages are untouched.
- [Spec text on monospace] → the total is set in the sans; Objekt data in monospace keeps naming the top-up amount on the card only.

## Migration Plan

One web deploy; the web image carries `packages/api`. No migration. No worker rebuild: the worker imports `services/offer/verify` and `notes`, `market/aggregate` and `trade/lists`, none of whose behaviour changes. Rollback: deploy the previous web image; nothing is stored.

## Order against open changes

`post-offer-rules` (29 of 33 tasks) and `post-name-and-list-follow` (25 of 28) are live and only await their owner checks; neither touches the files above beyond what `main` holds. Build from the newest `main`.

## Open Questions

The owner's product decisions. The specs and tasks are written for each recommendation; a different answer changes the task named.

1. **How does the total reach the top-up?**
   - (a) **Recommended:** the button "Offer {total}": one press opens the top-up with the total, paid by the sender, and nothing changes it after that. It keeps the rule that no top-up is filled for sale matches, needs no "following" state, and works when the sender also gives objekts for part of the price.
   - (b) The top-up opens filled with the total and follows the picks until the sender edits it. It reverses the sale-match rule (When no matches are added), makes leaving ask "discard?" on a builder the sender never touched, and needs rules for gives that cover part of the price and for counters. Changes tasks 3.4 and the third requirement.
2. **What happens to QYOP and No price picks?**
   - (a) **Recommended:** left out; the line reads "Asking total for 3 of 5: …" with a short line saying why.
   - (b) No total at all while any pick lacks a price. Simpler, but one QYOP objekt hides the help for the rest.
3. **An any-serial pick whose copies ask different prices (a hide-serial list priced copy by copy)?**
   - (a) **Recommended:** its card shows the range ("RM 10–RM 15") and it is left out of the total like QYOP. The seller chooses which copy to send, so no single amount is right.
   - (b) Count the cheapest copies. The total then reads lower than what the seller may send.
   - (c) Count the dearest copies. The total then reads higher than the seller may ask.
4. **Does the person receiving the offer see prices or the total?**
   - (a) **Recommended:** no. The card stays as today; the seller knows their own prices. Nothing stored, one deploy.
   - (b) The card shows today's asking total for the asks beside the amount offered. No migration, but it reads current prices, which may have changed since sending, and adds a read to every offer card.
   - (c) The server stores the asking total when the offer is sent (`offer.asking_total`, `asking_currency`) and both cards show it. Needs a migration (deploy order: migrate, then web), a server-side computation in `createOffer`, a field in the offer view, card copy and strings.

Not determined from the code, answered by task 1.1 if the owner approves the reads: how many sale lists on Trade have a currency with no rate (the button's reach), the largest number of sale entries one seller has on Trade (the payload), and how many hide-serial sale lists price copies differently (how often Question 3 matters).

## Owner's answers (2026-12-07)

Open Questions 1 to 4 are answered as recommended: the "Offer {total}" button (1), picks without a price left out of a partial total (2), a mixed-price any-serial pick showing its range and left out of the total (3), and no price or total on the recipient's card (4).

## Production counts

Task 1.1 (a) to (c), read on 2026-12-07 in a read-only transaction. A sale list "on Trade" here is one that leads a `trade_post` row with `lead_on_trade`, a close stand-in for `askableOnTrade`.

- 578 sale lists are on Trade, all with a currency. 3 hold a code with no `currency_rates` row as typed (`CHN`, `ISD`, `NTW`); `NTW` is an alias of `TWD`, so 2 lists get no button.
- The largest seller has 14,643 entries on sale lists on Trade. `salePrices` for that seller is the size to measure in task 2.3: keep each ask compact, and record the response's size before and after.
- 56 of the 578 hide serials. 2 of them price one collection's entries at more than one price, so Open Question 3's case is rare.
- Of 109,267 entries on those lists, 5,974 are QYOP and 54,693 have no price: half of all sale entries. The partial total and its explanation will be the common case, not an edge.

(d), the `EXPLAIN` of `allowedEntries` with the three added columns, was not run.

## As built

Built 2026-12-07 on `offer-sale-prices` from `main` `f92b1779`, uncommitted. `bun run check` (27 of 27 tasks) and `bun run build --filter=web` pass. Nothing was run against a database, a dev server or a browser.

### Per task

- **2.1** `EntryAsk`, `CollectionAsk` and `SalePrices` in `schemas/offer.ts`; `CandidatesPage.salePrices?` in `picker/shared.ts`.
- **2.2** `saleAsksOf(entries, held)` in `lib/offer-sale-asks.ts` (with `SaleEntryAsk`, `PricedEntry`, `HeldCopy`), 13 tests that start with the unpriced and QYOP cases, since half of all sale entries have no price. One test serialises a hide-serial list's prices and checks that no held or listed objekt id appears in them. The work is linear: entries are grouped by list and then by collection, each group walks the held copies of its own collection once, and a named entry is found through a `Map`.
- **2.3** `allowedEntries` selects `price`, `is_qyop` and `lists.currency` on its existing statement. `AllowedEntry.ask` is set only on a sale list with a currency. `resolveTheirItems(me, addressed, { fromList, withPrices })` builds `held` from the `tokens` and `copies` it has already read, de-duplicated by id and kept to the partner's linked addresses, with `spare` as `spareIds` tests it, and returns `salePrices` only with `withPrices`. `theirCandidates(me, addressed, { myWants, withPrices })` passes it on. Only `sidePage`'s whole-list branch asks for it; `theirPickerPage` and `suggestOffer` do not. No statement or round trip was added. The Verify step (local rows, statement count) is left to 4.1.
- **2.4** One bullet under Offer get sources in `packages/api/docs/offers.md`.
- **3.1** `stackPriceText` (and its `StackAsk` type, widened) moved into the existing `features/list/list-price.ts`, with its tests in a new `list-price.test.ts`. `side-items-sheet.tsx` imports it from there, and both old files are deleted.
- **3.2** `asking-total.ts`: `askOf`, `groupAsk`, `askingTotal`, `totalTopupCode`, `canOfferTotal` and `topupFromTotal` as Decision 3 gives them, plus `askCaption` (`stackPriceText` with `formatCurrency` in the list's currency), shared by the tile, the dialog and the cards. 20 tests; the partial total leads.
- **3.3** `groupItems(items, listOrder, askOf?)` sets `CopyGroup.ask` (the group's fold, through `groupAsk`) and `CopyGroup.asks` (each listed item's own ask, by pick key). `tileOf` carries `Tile.ask`: a single-copy tile takes that copy's ask, any other tile the group's. `CandidateTile` draws the caption under its first line. `SerialDialog` draws the group's caption in the header, and each row's and Any serial's own caption (in both the count and the checkbox forms). 4 tests in `copy-groups.test.ts`; 3 existing `toEqual` tile expectations gained `ask: null`.
- **3.4** `BuilderForm` reads `theirs.data?.salePrices?.[postSlug]` (none on a Buy post). It hands `SideColumn` (You get only) `priceOf`, which becomes each card's first `TileNote` (a new `TileNote.price` flag sets a price at full contrast, and "No price" stays muted), and `total`, which `SideColumn` draws under the grid as `AskingTotalLine`: the line, the partial line with `offer_price_total_left_out` under it, " ≈{converted}" from `formatConverted` in muted text, and the outline `Button size="sm"` while `canOfferTotal` holds. The button runs `flushSync(setTopup(topupFromTotal))`, then focuses `amountRef`.
- **3.5** Five keys in en, ko and ja with the texts from Decision 7; the three files hold the same keys.
- **3.6** One paragraph under Offer builder in `apps/web/docs/offers.md`.
- **4.3** No `AGENTS.md` changed.

### Departures

- **The picker gets the prices from the form, not from its own `useQuery`.** Task 3.3 has `TheirsGrid` read `salePrices` from `useQuery(theirCandidatesOptions(to))`. Built instead: `BuilderForm` passes the post's prices as `PickerRules.post.prices`, and `PickerBody` puts `sale: { askOf, currency }` into `PickerSelectionContext`, for You get only. `CandidateGrid` passes `sale.askOf` to `groupItems`, and `OfferPicker` passes `sale.currency` to `SerialDialog`. Why: the query's `staleTime` is 30 s, so a second observer mounted with the picker would refetch the whole list (the largest response the builder reads) each time the picker opens after 30 s. Also, the serial dialog is rendered by `OfferPicker`, outside `TheirsGrid`, and needs the same currency. The effect is the same: You give's picker has no `sale`, so it passes no `askOf`.
- **`CopyGroup.asks`.** The dialog's rows read their own ask from the group (`asks`, by pick key) rather than calling `askOf` again. That keeps the dialog free of the prices object.
- **`TileNote.price`.** `TileNote` had only muted and warning tones. A price needed full contrast, so the type gained one optional flag.
- **ko/ja wording, kept as specified, but flagged.** `offer_price_total_left_out` says "아무 시리얼" / "任意のシリアル", while the UI's Any serial label is "시리얼 무관" / "シリアル指定なし" (`offer_any_copy_label`). The owner may want the texts aligned.

### Response size

`salePrices` adds about 15 to 18 bytes per listed, held copy on a list that shows serials: an 8-digit objekt id key with its quotes and colon (11 bytes), the value (4 to 6 for a KRW price, 4 for `null`, 6 for `"qyop"`) and a comma. It also adds about 40 to 60 bytes per collection under `any`. For the largest seller (14,643 entries on sale lists on Trade) that comes to roughly 220 to 270 KB for `objekts`, plus up to about 100 to 200 KB for `any` if most entries are separate collections. A whole-collection entry expands to every copy held, so a seller with many such entries can exceed the entry count. The items the same response already carries are about 230 bytes each, roughly 3.4 MB for that seller, so the field adds about 7 to 12 % before compression. This is estimated, not measured; task 4.1 or a production read measures it.

Smaller shapes that keep "unpriced" (`null`) apart from "not on this list" (absent): grouping ids by ask (`[[6000, ["id", …]], [null, […]]]`) drops the value and colon per copy, about a third of `objekts`. Leaving out copies whose ask equals their collection's whole-collection entry would save more, but it needs a per-collection default field and a lookup rule on the web. Neither is built: the design's shape compresses well (keys and values repeat), and it reads straight through `askOf`.

### Owed to a browser (task 4.1)

The Verify steps of 2.3 (local rows, statement count, no objekt id under a hide-serial list in the network panel, no `salePrices` on a page with `offset`), 3.1 (the "+N" sheet still reads a range, QYOP and No price), 3.3 (tile and dialog prices on a sale post, none on a have post or You give) and 3.4 (prices on the cards, the total, the button filling the top-up and focusing the amount, an edit bringing the button back, no line on a have post).

### Review fixes

An independent review raised six points. Each was checked against the code, and all six held.

1. **Label in name.** The button's `aria-label` replaced its visible "Offer {amount}", so voice control could not reach it by what it shows. The `aria-label` is gone: the visible text is the name, and `offer_price_offer_total_label` is now a `hidden` sibling that the button references through `aria-describedby` (`builder/side-column.tsx`).
2. **ko/ja wording.** `offer_price_total_left_out` now uses the UI's own Any serial label: ko "…가격이 다른 시리얼 무관 선택은…", ja "…価格が違う「シリアル指定なし」は…". The QYOP and No price terms in both sentences already matched `list_manage_objekt_set_price_qyop` and `list_price_none`, so they stay. This replaces the flag under Departures.
3. **Shown and filled amounts agree.** `askingTotal` now rounds each price to the list currency's own decimals before it sums, so a KRW price of 4,999.5 counts as the ₩5,000 its card shows. The decimals come from the new `currencyDigits` (`settings/currency-format.ts`), which uses the same `Intl.NumberFormat` currency formatting as `formatCurrency` and maps aliases through `normalizeCurrency`. A code the runtime rejects gets 2. The line, the button's label and the amount it fills are therefore one figure. Rounding each price, rather than the sum, keeps the total equal to the sum of the prices on the cards.
4. **A pick that can't be sent shows no price.** The new pure `shownAsk(prices, pick, sendable)` returns no ask for a pick that can't be sent. `askingTotal` and the cards' `priceOf` in `form.tsx` both go through it with the same predicate (`reasonOf("get", pick) === null`), so a card and the line can no longer disagree. The pick's own warning is unchanged.
5. **`anyCopyScope` removed from `saleAsksOf`.** It filtered nothing. A copy reaches the scope test only when it has an ask on this list: either its own named entry (so the collection's scope is a set holding its id, or `null` when a whole-collection entry also exists) or the list's whole-collection entry (scope `null`). Either way it is in scope. `anyCopyScope` also builds a fresh `Set` for each named entry, which is quadratic in one collection's named entries. A comment at the `spare` test records why no scope check is needed.
6. **Tests added.**
   - `offer-sale-asks.test.ts` (now 18): a hide-serial list's named prices beside an unpriced whole entry (a range with `unpriced`); a currency typed as `WON` kept as typed; an entry naming a token of another collection pricing nothing.
   - The token and copy de-duplication moved into the pure `heldCopies(objekts, owners, reserved)`, which `resolveTheirItems` now calls, so `theirs.ts` was not restructured. Two `heldCopies` tests: a copy read twice is held once; other addresses are dropped and `spare` follows transferable and reserved.
   - `asking-total.test.ts` (now 23): a KRW total of three copies at 4,999.5 equals 15,000, an integer, the same as the amount `topupFromTotal` fills; `WON` reads KRW's decimals; `shownAsk` hides a pick that can't be sent, and the total counts it in neither count.

`bun run check` (27 of 27) and `bun run build --filter=web` pass after the fixes.

New browser scenarios for task 4.1:

- A KRW list with a fractional price (for example 4,999.5): the card shows ₩5,000, and the line, the button and the filled amount all read the same total.
- A pick in a trade in progress: outlined with its reason, no price on its card, and left out of the line and both counts.
- With a screen reader: the button is announced as "Offer {amount}" with "Set the top-up to {amount}, paid by you" as its description, and voice control can press it by its visible text.

## Local proof

2026-12-07, the uncommitted change in this worktree (HEAD `f92b1779`), dev server on port 3200 with `.env.local` (local `prodcopy`, 2,099 `trade_post` rows), driven with the `browser-use` CLI in two isolated browser contexts, at 1440 px and 390 px. Local Test 1 (T1) was the seller: SQL linked it to an unlinked `user_address` row holding 55 transferable objekts. Local Test 2 (T2) was the sender: SQL linked it to an unlinked row holding 10 objekts. Both signed in through the login form after hydration. T1 made five posts through the composer (Sell "spares", KRW, shows serials; Sell "quiet", KRW, hides serials; Sell "bulk", KRW; Swap "doubles" with a have list; Buy "wanting"). T2 made a Sell post "binary sale" (one copy at 7,000 KRW) and a Buy post "hunt". Every price came from the composer's Add dialog, the fractional 4,999.5 KRW included (the field accepted it). SQL was used only for what the app can't do: the two links; a whole-collection entry (`summer26-yejoon-212z` at 4,000, on "spares"), since the app adds bound lists' entries per copy and the copy holds no whole-collection entry on a bound sale list; and "bulk"'s currency set to `CHN` for one scenario and set back. No code was changed.

Seen in the browser and in the response bodies, each compared with the `list_entries` rows:

- **Prices in the picker ("spares").** Tiles: DoHun 104Z #986 ₩6,000; YeJoon 105Z "Choose from 2 serials" ₩6,000–₩9,000; DoHun 107Z QYOP; DoHun 302Z "No price" (muted, `oklch(0.7 …)` against the foreground's `oklch(0.965 …)`); Towa 102Z ₩3,000; TaeIn 101Z ₩5,000 (stored 4,999.5); YeJoon Su26 212Z "Choose from 3 serials" ₩4,000 (the whole-collection entry). YeJoon 105Z's serial dialog: header ₩6,000–₩9,000, "Any serial · ₩6,000–₩9,000", #26 · ₩6,000, #387 · ₩9,000. 212Z's dialog: every row ₩4,000. The rows' accessible names carry the price ("estimated #26 ₩6,000"), and a tile's description is its caption.
- **The total.** #26 plus an any copy of 212Z: "Asking total: ₩10,000 ≈$7.53". Adding QYOP, No price and TaeIn 101Z: "Asking total for 3 of 5: ₩15,000 ≈$11.29", with "QYOP and No price objekts aren't added, nor any serial whose copies ask different prices." under it. The cards read ₩6,000, ₩4,000, QYOP, No price, ₩5,000. $11.29 is 15,000 × the local KRW rate (0.000752927). Read as a buyer, the line is clear: "3 of 5" counts copies, and the sentence names every reason a pick is left out, though it doesn't say which reason applies to which pick.
- **Fractional KRW.** TaeIn 101Z at 4,999.5: the card ₩5,000, the line ₩15,000 (6,000 + 4,000 + 5,000), the button "Offer ₩15,000", and 15,000 filled. One figure throughout.
- **An any pick counted twice.** On "quiet", EunSung Su26 213Z (two copies at 3,000, stepper set to 2): card "×2 ₩3,000", and the line "Asking total for 2 of 4: ₩6,000 ≈$4.52".
- **Hidden serials ("quiet").** Tiles "Any serial · 3 available ₩5,000–₩8,000" (YeJoon 106Z), "Any serial · 2 available ₩3,000" (EunSung 213Z), "Any serial · 2 available ₩2,000" (GiWoong 213Z, one copy at 2,000 and one unpriced). The YeJoon 106Z any pick (range) and the GiWoong pick were left out of the total. In the real `offer.candidates` response (read through CDP `Network.getResponseBody`), `salePrices.SRjWKksmT.objekts` is `{}` and `any` holds only per-collection ranges and flags. No objekt id sits under that list.
- **The response.** The whole-list read (`side: "theirs"`, no `offset`, batched with `market.rates`) carries `salePrices` for the three sale lists, values equal to the rows: "spares" `objekts` 10 keys (the three 212Z copies at 4000, 30028299 6000, 30452135 9000, 30701882 6000, 31018550 "qyop", 31018744 3000, 31094245 4999.5, 31118069 null), "bulk" `{"30701882": 5000}`. The picker page (`offset: 0`, `fromList`) carries none.
- **Statements**, counted by wrapping `pg.Client.prototype.query` in a throwaway script that called the services against the local database (no database setting changed). One whole-list `offer.candidates` for T1 as seen by T2: 17 main-database and 5 indexer statements after the change, and the same 17 and 5 on a detached worktree of `f92b1779` (before). `theirCandidates` plus `partnerListChoices` alone: 9 and 5 with and without `withPrices`. The picker page: 6 and 5, unchanged.
- **Response size** (`JSON.stringify` of the page, before oRPC framing and compression). T1, 23 items: 17,761 bytes, 16,806 without `salePrices` (941 bytes, +5.7 %). The two largest sale sellers in the copy, read directly through the services (the larger refuses T2's offers, so its `Addressed` was built by hand): 10,011 items, 7,138,519 bytes, `salePrices` 312,504 (+4.6 %; 4 sale lists, 5,139 `objekts` keys, 4,872 `any` keys); 3,447 items, 3,890,733 bytes, `salePrices` 125,518 (+3.3 %; 3,145 `any` keys). The field grows with the held copies on lists that show serials (about 15 bytes each) and with the collections under `any` (about 40 to 60 bytes each), and stays at roughly 3 to 6 % of a response that already carries about 700 bytes per item. `any` also lists collections of a list that shows serials where only one copy is listed and no any item exists. That is harmless, and small.
- **The button.** "Offer ₩15,000": accessible name "Offer ₩15,000" and description "Set the top-up to ₩15,000, paid by you" (`Accessibility.getFullAXTree`). Pressed, the top-up opened with 15,000, KRW and "You pay", focus on the amount field (`aria-roledescription="Number field"`), and the button went. Typing 12,000 brought "Offer ₩15,000" back, with the line unchanged. Pressed again, then Towa 102Z added: the top-up stayed at 15,000, and the line read "Asking total for 4 of 6: ₩18,000" with "Offer ₩18,000".
- **Matches, Remove matches, leaving.** From the row (T2's "hunt" wants three of "spares"' collections): three priced matches, the top-up closed, "Asking total: ₩14,000 ≈$10.54" with its button. Button, then Remove matches: no picks, no line, and the top-up kept ₩14,000. Cancel asked "Discard this offer?", and so it did with picks.
- **A currency with no rate.** "bulk" as `CHN`: the card "CHN 5,000.00", "Asking total: CHN 5,000.00", no "≈" and no button, at both widths.
- **Offer on.** Moved to "bulk": the tile for #986 read ₩5,000 against ₩6,000 on "spares", so the price follows Offer on in the picker. The picks from "spares" turned "Not on #P-007", with no price and no line. A pick of #986 made on "bulk" turned "Not on #P-005" when Offer on went back, because a pick keeps its list (behaviour from before this change), so the card never shows the other list's price. On the have post: no price on the tile, dialog or card, and no line. On the Buy post: "asks for nothing", and no line.
- **You give.** T2's own copy at 7,000 KRW: no price in the give picker or on the card. T1's give cards from its sale lists showed none either.
- **A pick in a trade in progress.** After the local send below was accepted (trade 5582), Make offer from Market's listing of Towa 102Z #702: the card was outlined "In a trade in progress" with no price and no line. With DoHun 104Z #986 added: "Asking total: ₩6,000". The picker's disabled tile for #702 still shows ₩3,000 beside its reason.
- **Market.** The listing of #387 at ₩9,000 ≈$6.78 → Make offer: the card ₩9,000, and "Asking total: ₩9,000 ≈$6.78".
- **Send.** Stopped at the boundary with CDP `Fetch` (the request aborted, nothing stored): `{"get":[…6 picks…],"topup":{"amount":15000,"currency":"KRW","payer":"from"},"postId":1002834,"post":"zU5zlGqrn"}`. No price field. The one real local send was T1 to T2 on "hunt", giving Towa 102Z #702 (₩3,000 on "spares") with ₩10,000 paid by T2 (offer 18668, `topup_payer` `to`). T1's card: "+ ₩10,000 paid by them · paid outside, not verified". T2's: "+ ₩10,000 paid by you · …". Neither card shows a price or a total.
- **Counter with a top-up.** T2's Counter of 18668: Offer on #P-005, You get Towa 102Z #702 ₩3,000, the top-up open with 10,000 KRW and "You pay", and "Asking total: ₩3,000 ≈$2.26" with "Offer ₩3,000". Not sent.
- **The "+N" sheet** of "spares" at 390 px, All 7: ₩5,000, ₩3,000, ₩6,000, ₩4,000, No price (muted), QYOP, and ₩6,000–₩9,000 for the stack of two.
- **390 px.** The builder with the total, the button and the filled top-up, the picker on "quiet", the serial dialog, the CHN line and the trade-in-progress state: `scrollWidth` equal to `clientWidth` every time, and no element past the viewport. A range wraps after its dash on a narrow tile.

Defects found: none. No code was changed. `bun run check` (27 of 27) and `bun run build --filter=web` pass.

Not reached, or reached differently:

- An any pick of 2 on a whole-collection entry of a list that shows serials. The serial dialog offers that list's Any serial as a single checkbox, and only a hide-serial group gets a stepper, so the count of 2 was proven on "quiet" instead. The spec's "two copies in any serial of Lynn 301A, which 'spares' lists as the whole collection" can't be built in the UI as it is.
- The spec's "Same copy on two sale lists" holds for the picker. On a card, the pick turns "Not on" the other post instead of taking its price, as described above.

For the owner (behaviour as built and specified, not bugs):

- An any pick over copies of which some are priced and some unpriced (GiWoong 213Z on "quiet") shows "₩2,000" on its card and tile, like the "+N" sheet, yet is left out of the total. The explanation's "any serial whose copies ask different prices" covers it only loosely. Design Risks names this case.
- A disabled picker tile in a trade in progress still shows its price.

Restore: offer 18668 was removed by SQL with its item, message, conversation 13290 and both members, trade 5582 and its leg, and the two offer notifications, since the app has no delete for them. Every post was deleted through Edit post › Delete post, five of T1's and two of T2's, with their lists and entries, the SQL whole-collection entry included. T1's `trade_post_number.last` was set back to 4, and T2's new row was deleted. Both `user_address` rows were set back (`user_id`, `linked_at`, `is_default`); an export of both rows before and after is identical, and no second address row appeared. Both accounts were signed out through the account menu, and the browser contexts were closed. Before and after, identical: 2,099 `trade_post` (0 for T1 and T2), 9,996 `lists` (0), 1,193,291 `list_entries` (0), 18,662 `offer` (0), 56,196 `message` (0), 140,221 `notification` (0), 0 conversations, 3,140 linked of 728,759 `user_address`, 1 session in all (0 for T1 and T2). No credential reached a URL or the dev-server log.

## Deploy on production (task 4.2, 2026-12-07)

Main was pushed at `1b16a0b6` and the owner pulled web (no migration, no worker rebuild). The look below was made signed in as the owner's account, on a sale post priced in USD whose list hides serials. No offer was sent: the form was discarded through its own "Discard this offer?" dialog.

- Picker tiles show their prices ($2.50, $4.00), and each pick under You get shows its price.
- Three picks read "Asking total: $9.00" ($2.50, $2.50 and $4.00). The two entries read from the database hold 2.5 in USD.
- The button reads "Offer $9.00", with no `aria-label` and the description "Set the top-up to $9.00, paid by you". Pressing it opens the top-up with 9, USD and "You pay", focus on the amount, and the button goes away.

Not seen on production, so proven locally only (Local proof): the partial total, a QYOP or unpriced pick, the "≈" converted figure, and per-copy prices in the serial dialog of a list that shows serials.

Task 1.1 (d), the `EXPLAIN` of `allowedEntries` with the three added columns, was never run on production. The local proof counted the same number of statements before and after (17 and 5 for the whole list), and the read gains columns only.
