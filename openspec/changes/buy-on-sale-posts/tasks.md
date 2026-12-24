# Tasks

**Read first:** design.md (Decisions 1 and 2 hold the state and event tables) and the specs in this change. `offers/` below is `apps/web/src/features/offers/`, `trade/` is `apps/web/src/features/trade/`. Line numbers are from `cf4087b8`.

**Rules for every task**

- No commit, push, deploy, migration or database write without the owner's go-ahead for that action. No `git stash`: every worktree shares the stash. Use a WIP commit on a work branch.
- The root `.env` is production. Run the dev server with `.env.local` (local Postgres). In a new worktree, run `scripts/setup-worktree.sh` first.
- "Checks pass" means `bun run check --filter=<package>` for each package touched, and `bun run build --filter=web`.
- Tests cover pure modules only (`bun test`), with no database.
- Add a message to `apps/web/messages/en.json`, `ko.json` and `ja.json` in the task that first uses it, and delete the keys a task stops using: the structure test fails on a missing key and on an unused one. The texts are in the table at the end. Run `bun run paraglide:compile` in `apps/web` after.
- Comment only a non-obvious why.

## 1. One sum for the asking total

- [x] 1.1 Move `currencyDigits` from `apps/web/src/features/settings/currency-format.ts:25-37` to `packages/lib/src/currency.ts`, and import it from there. Add `packages/lib/src/currency.test.ts`: KRW and WON give 0, USD gives 2, an unknown code gives 2. Verify: `bun test packages/lib/src/currency.test.ts`. Checks pass for `@repo/lib` and `web`.

- [x] 1.2 Add `packages/api/src/schemas/asking-total.ts` with `AskPart`, `AskingTotal`, `centsShown`, `askPart` and `sumAsks` (design.md, Decision 8), using the arithmetic now in `offers/asking-total.ts:44-95` (`centsShown`, `oneAmount`). `askPart` gives `totalCents: null` for QYOP, unpriced or several prices. Test beside it: a price of `Math.fround(4.99)` for 3 copies gives 14.97; 4,999.5 KRW gives 5,000; a null part raises `count` only; all null gives `counted: 0` and amount 0; one part of 4 copies with its own `totalCents` adds that amount once. Verify: `bun test packages/api/src/schemas/asking-total.test.ts`. Checks pass for `@repo/api`.

- [x] 1.3 In `offers/asking-total.ts`, keep `askingTotal(picks, prices, sendable)` with the same results (null when nothing is priced), built from a new `askParts(picks, prices, sendable)` and `sumAsks`. Verify: `offers/asking-total.test.ts` passes with its `askingTotal` cases unchanged. Checks pass for `web`.

## 2. The money's state

- [x] 2.1 In `offers/builder/draft.ts`, give `TopupState` the fields `edited` and `asked`, and make `payer` nullable (design.md, Decision 1). `initialTopup`: a prefill is `edited`; a near match sets the payer; else the payer is null. `toggleTopup`: on clears `asked` and sets `edited` when an amount is remembered; off clears `edited`. `topupForNear` takes a `buying` flag: it returns the state unchanged when it is `asked`, the verb is buy and the offer is a purchase; when it opens the top-up it clears `asked` and `edited`. `topupRestored` follows the same rule, with the flag for the offer as Undo leaves it. `topupWithoutNear` sets the payer back to null when it closes the top-up. Until 3.1, `form.tsx` passes false for the flag, `topupValue` reads a null payer as "from", and `form.tsx` passes `Topup` the payer from `topupNow`. Update the "top-up state" tests in `draft.test.ts`. Verify: `bun test offers/builder/draft.test.ts` from `apps/web/src/features`. Checks pass for `web`.

- [x] 2.2 Add `offers/builder/money.ts`: `fillOf`, `currencyStart`, `moneyView`, `payHint`, `canTakeTotal`, `editAmount`, `editCurrency`, `pickPayer`, `takeTotal`, `askPrice`, `namePrice`, `postChanged` (design.md, Decisions 1 and 2). In `apps/web/src/features/settings/use-currency.ts`, `useCurrency` also returns `rates: RatesStatus` ("ready", "loading" or "failed"), from the query's data and status; its other results stay the same. The edit functions take the state and the current view, so they can keep what was shown. `moneyView` will replace `topupValue`, `canTakeTotal(fill, view)` will replace `canOfferTotal`, and `takeTotal` will replace `topupFromTotal`; task 3.1 deletes the three and their tests. `money.test.ts` holds:
  - one test per cell of the States table and per row of the Events table;
  - `fillOf` null for: no picks, one unpriced copy, a sendable pick with no known price, a code with no rate, a total of 0, a total above `TOPUP_MAX`;
  - an amount edited to the number already shown returns the same state object;
  - followed 9,000 KRW, currency changed to USD: blank, USD, not following;
  - get-first swap: 9,000 KRW followed, then a give: the top-up is closed and `offerInput` sends no money; with 9,000 typed over a fill of 8,000, it is open with 9,000, paid by the sender;
  - Undo: matches on both sides and a closed top-up, an own priced pick under You get, Remove matches (the amount follows), Undo: the top-up is closed again. The same with a top-up a near match had opened: it is back, open and blank;
  - a replaced give: a swap with one give and no money, that give removed (the amount follows), another added: closed, no money;
  - payer "to" and 5,000 typed in a swap, the give removed: the fill shows, paid by the sender, and 5,000 is not sent; a give added: 5,000 with payer "to" is back; an amount typed in the purchase in between: that one stays, payer "from";
  - the same 5,000 typed on a Buy post (`payerStart: "to"`), then `postChanged` to a sale post and no give: the fill of the new picks shows;
  - a near sell added to a purchase that is filled, blank, emptied or asked: open and blank, payer "to"; with a typed amount: no change. A near buy added to a filled purchase: it still follows, and a give then leaves the top-up open and blank;
  - followed, currency changed, then "Use", "Ask" and "Name a price": the amount follows in the sale post's currency. After Remove top-up, a purchase follows, and Add a money top-up in a swap brings the old number back;
  - `currencyStart`: each of its four lines, and a USD post while rates load: ready;
  - rates loading: `loading`, no amount; in a top-up, an amount typed then takes `start.currency` once the rates arrive. Rates failed on a KRW post: blank in KRW, `payHint` says exchange rates can't be loaded, a typed 9,000 is sent as KRW, Ask sends no money. Rates arriving after a failure: it fills;
  - `payHint`: each case, and never the no-rate text while the rates load or have failed; a total of 0 gives the plain hint;
  - `payerStart: "to"`, an amount typed, then `payerStart: "from"`: the payer stays "to".

  Verify: `bun test offers/builder/money.test.ts`. Checks pass for `web`.

- [x] 2.3 Drafts and Send, in `offers/builder/draft.ts`:
  - the form passes `holdsDraft` a top-up with `on: false` while the view is following. Tests: a filled amount over an unchanged prefill is no draft; a typed one is; Asked is not; a counter's untouched top-up is not.
  - `sendGate` takes an optional `buying` and `loading`. With a blank amount in a purchase its hint is `offer_pay_hint`. While loading, Send is disabled and, once something is picked, the hint is `offer_pay_loading`. Test both, and that a purchase with no picks still hints `offer_builder_empty_hint`.

  Verify: `bun test offers/builder/draft.test.ts`. Checks pass for `web`.

## 3. The offer page

- [x] 3.1 The section and the form:
  - Take the amount and currency fields out of `offers/builder/topup.tsx` as `MoneyFields`, used by `Topup` with no visible change.
  - Move `AskingTotalLine` and `TotalLine` out of `builder/side-column.tsx:50-94` into `builder/asking-total-line.tsx`. The button reads `offer_price_use_total`, described by `offer_price_use_total_label`. It shows only when `canTakeTotal`.
  - Add `builder/pay.tsx`: an `h2` "You pay" (`offer_topup_payer_you`), the near reason if any, `MoneyFields`, then one `role="status"` holding the total line and the hint for a blank amount from `payHint` (`offer_pay_rates_failed`, `offer_pay_no_rate`, `offer_pay_unpriced`, `offer_pay_partial` or `offer_pay_hint`), then "Ask for their price" while the amount is blank and a sendable copy is picked, then the `offer_topup_unverified` warning. Asked: the `offer_pay_asking` line, "Name a price", and the total line if there is one. Loading: a `Skeleton` in place of the fields, with no hint and no "Ask for their price".
  - Focus: "Ask for their price" moves it to "Name a price"; "Name a price" and "Use {amount}" move it to the amount (`flushSync`, as `Topup` does).
  - In `builder/form.tsx`: `buying` is `chosen?.type === "sale" && give.length === 0 && request.counter === undefined`. Build the `MoneyContext`, use `moneyView` for `topupNow`, draw `pay.tsx` in place of `Topup` when buying, and pass the total to You get only when not buying.
  - Adding the first give needs no code of its own: `moneyView` reads the state as a top-up. `addNear` (`:296`) and `undoRemove` (`:332`) pass the new `buying` flag to `topupForNear` and `topupRestored`.
  - Offer on's `onChange` (`:454`) runs `postChanged` too.
  - Delete `topupValue`, `canOfferTotal` and `topupFromTotal` with their tests.

  Verify on the dev server: each scenario of "You pay on a sale post", "The amount follows the picks", "Editing the amount", "Name your price", "Ask for their price", "When exchange rates are missing", "Money when the purchase changes" and "Money the other person was to pay", and those in `web-trade-near-matches`. Checks pass for `web`.

- [x] 3.2 Who pays: `payerStart` is "to" when `offerOn.gives` is an object with `buy`, or in a counter with gives and no gets; else "from". Put the rule in `money.ts` as a pure function with tests for: a Buy post, a partner with only Buy posts, a have post, a counter that only gives, a counter with both sides. Verify: the tests, and in the browser the scenarios of "Who a top-up starts with". Checks pass for `web`.

- [x] 3.3 Title and first frame:
  - `trade/offer-loader.ts`: `boundOwner` already reads each linked list; also return `saleLists`, the slugs whose `listType` is "sale" (empty on every other return).
  - `offers/offer-link.ts`: pure `startsOnSale(search, saleLists)`: false with a `counter` or a `match`, else whether `start ?? to` is in `saleLists`. Tests: a Market link, an objekt link, Make offer on this post with no match, a post with matches, a counter, a chat start.
  - `routes/(container)/trade/@{$handle}/offer.tsx`: set `request.onSale` from it, false when `foreign`; use it for the document title.
  - `offer-builder.tsx`: hold `buying` in state, starting at `request.onSale`; `BuilderForm` reports changes the way `onDraft` does; `builder/header.tsx` shows `offer_buy_title` when buying.
  - `form.tsx`: while `theirs` is pending and `request.onSale`, treat the offer as a purchase, pass `loading` to `pay.tsx` and `sendGate`, as while the rates load.

  Verify: with the network throttled, a Market link shows "Offer to buy from {name}" and "You pay" from the first frame, and never "Add a money top-up". Checks pass for `web`.

- [x] 3.4 Docs, `apps/web/docs/offers.md`, Offer builder: one paragraph. The followed amount is worked out in `money.ts` and never stored, which is also why it goes when a give is added: never copy it into state; a set price or any other new price enters through `askParts`, and the sum lives in `packages/api/src/schemas/asking-total.ts`. Verify: `bunx oxfmt --check apps/web/docs/offers.md`.

## 4. Ways in

- [x] 4.1 Add `offers/buy-label.ts`: `SalePrice = { amount: number; currency: string } | null` and `buyLabel(price: SalePrice | undefined)`: an amount above 0 gives `trade_buy_for`, null and an amount of 0 `trade_buy_name_price`, undefined `trade_buy_offer`. Test the four. Verify: `bun test offers/buy-label.test.ts`.

- [x] 4.2 The objekt view:
  - `trade/near.ts`: `ObjektAsk` gains `sale: boolean` and `price?: SalePrice`. Add `OpenSideObjekt = (objekt, near?, price?: SalePrice) => void`, and use it for `SideProps.onOpen` (`trade/side-props.ts`), the sheet and the strip.
  - `trade/side-items-sheet.tsx`: on a sale side, `SideCard` passes the price: the amount when `price.min === price.max`, there is no `qyop`, and the list has a currency; else null. `openObjekt` passes it on. A strip's tile passes no price, so it reads "Offer to buy".
  - `trade/post-block.tsx:165-184`: `openFrom` puts `sale` and `price` on the ask.
  - `trade/objekt-offer-note.tsx`: the button reads `buyLabel(ask.price)` when `ask.sale`, else `trade_objekt_offer`.

  Verify in the browser, on a sale post: "+N" sheet at one price, at a range, QYOP, no price, a price of 0; a sale list with no currency ("Name your price"); a strip tile ("Offer to buy"); a have post. Checks pass for `web`.

- [x] 4.3 Market: `apps/web/src/features/objekt/drawer/market-row.tsx:137-142` labels the offer item with `buyLabel`, from `item.price`, `item.currency` and `item.isQyop` by the same test as `listingPrice` (`market-listing.ts:62-78`). Test the mapping in `market-listing.test.ts`: priced, priced at 0, QYOP, no price, no currency. Verify: a listing's menu reads "Buy for …" and opens the page filled. Checks pass for `web`.

## 5. The seller's side

- [x] 5.1 The card: add `offers/card-price.ts`, pure `noPriceNamed(offer, saleSlugs)`: true when the viewer did not send it, `topup` is null, `get` is empty, `give` is not, and `offer.post?.slug` is one of the viewer's sale lists. Tests: each condition false in turn, and all true. In `offers/offer-body.tsx`, where the top-up line is (`:147-152`), show `offer_card_no_price`, or `offer_card_no_price_note` when there is a note, in muted text. The lists come from `useUserLists()`. Verify: the scenarios of "No price named on the card". Checks pass for `web`.

- [x] 5.2 Accept: add `bringsNothing(offer)` to `offers/lopsided.ts`: `get` is empty and `topup?.payer` is not "them". Tests: nothing back; the viewer pays; the other person pays; a gift received; a lopsided swap. In `offer-body.tsx:255`, open the dialog for either case, with `offer_accept_nothing_title`, `offer_accept_nothing_desc` or `offer_accept_nothing_pay_desc`, and `offer_accept_nothing_counter_hint` when Counter shows. Verify: the scenarios of "Confirm an accept that brings nothing"; the lopsided dialog reads as before. Checks pass for `web`.

- [x] 5.3 The trade page:
  - `offers/next-step.ts`: `yourTurn` and `theirTurn` gain `pay: "you" | "them" | null` (design.md, Decision 7). Tests in `next-step.test.ts`: buyer waiting, seller to send, both sides with money, payee who has sent, no top-up.
  - `offers/next-step-text.ts`: `payText(pay, { name, amount })` gives `offer_next_pay` or `offer_next_agree_payment`. Test both.
  - `offers/next-step-banner.tsx`: the rest of the card stays as it is. On `theirTurn`, the payer's line replaces `offer_next_nothing_to_do`; on `yourTurn` it is its own line under the body. The amount comes from `topupAmount` (`format.ts:49`).
  - `apps/web/docs/offers.md`, Trade page: one sentence saying the site keeps no paid state, so the line stays.

  Verify: `bun test offers/next-step.test.ts offers/next-step-text.test.ts`. Checks pass for `web`.

## 6. Proof

- [x] 6.1 **Needs the owner's go-ahead:** local rows in the `.env.local` database for two test accounts, each with a linked Cosmo profile. The seller has: a KRW sale post that also takes swaps, with a priced, a QYOP, an unpriced and a zero-priced copy; a sale post that hides serials, with two prices for one collection; a sale post in a currency with no rate; a sale list with no currency; a have post; a Buy post. Verify: the owner approved, and the rows exist locally only. If refused, fill the page's query cache in the browser with a public post's entries, and record which checks that leaves out.

- [x] 6.2 Browser check at 1440 px and 390 px, with `browser-use` against the automation Chrome (`BU_CDP_URL=http://127.0.0.1:9333`). Use a tab of your own, by target id. For a signed-out pass, use an isolated context. Wait for hydration before submitting a login form; if a credential reaches a URL or a log, delete the log and tell the owner to rotate it. Check:
  - From the sheet, a strip and a Market listing: the label, the title, the filled amount, Send in one press.
  - Every row of the Events table in design.md, by hand.
  - The swaps of design.md, Decision 2: from an objekt at one price, add a give (no money, "Use" beside the total); Remove matches then Undo; replace the only give; "{name} pays" typed, the give removed and another added.
  - The rates request held back, then blocked, on the KRW post: the placeholder with Send disabled, then "Exchange rates can't be loaded right now" with no word of a missing rate; send once with a typed KRW amount and once with "Ask for their price".
  - Offer on moved from sale to have, to another sale post, to the Buy post, and back.
  - Focus and blur on a filled amount leaves it following. Keyboard only: Ask, Name a price and Use move focus as written.
  - An untouched page leaves without a question; a typed amount asks.
  - Desktop: the money section stays in the left column when a give is added, as Add a money top-up. Phone: "You pay" directly follows You get, and the page does not scroll sideways.
  - After local sends: the seller's card with money, with none, and with none plus a note; the Accept dialog; the trade page as both people.
  - An old link (`?to=…&start=…&ask=…`) opens as before.
  - Korean and Japanese: nothing cut off in the section, the buttons and the dialogs.

  Record the results in design.md under "Local proof". Verify: every item passed, or fixed and checked again.

- [x] 6.3 `bun run check` and `bun run build --filter=web` pass on the whole repo, and `openspec validate buy-on-sale-posts --strict` passes.

- [x] 6.4 Run `/pstack:no-comments` on this change's own diff, before the code review: the files this change touched since its base commit, never the whole working tree, which can hold another session's work. Only the owner can start it, so ask for it. Fix the findings that hold. Verify: its report is in, and each `MUST KILL` is fixed or listed as open in design.md under "As built".

- [ ] 6.5 **Needs the owner's go-ahead:** deploy web. No migration, no worker rebuild. The owner then opens "Buy for …" on a sale post on production, checks the title, the amount and "You pay", and leaves without sending. Verify: the result is recorded in design.md under "As built".

- [x] 6.6 Last: state that no `AGENTS.md` changes. The rules this change adds are in `apps/web/docs/offers.md`, which `apps/web/AGENTS.md` already names for `features/offers/`. If the build added a trap for another package, add it to that package's `AGENTS.md` instead. Verify: `git diff --stat` against the base matches the statement.

## Messages

Existing keys that go: `offer_price_offer_total`, `offer_price_offer_total_label`.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_buy_title` | Offer to buy from {name} | {name}님에게 구매 제안 | {name}さんへの購入オファー |
| `offer_price_use_total` | Use {amount} | {amount}(으)로 설정 | {amount}に設定 |
| `offer_price_use_total_label` | Set the amount to {amount}, paid by you | 금액을 {amount}(내가 지불)로 설정 | 金額を{amount}（あなたが支払い）に設定 |
| `offer_pay_unpriced` | {name} hasn't set one price for what you picked. Enter what you'd pay. | {name}님이 고른 오브젝트에 하나의 가격을 정하지 않았습니다. 지불할 금액을 입력해 주세요. | {name}さんは、選んだObjektに一つの価格を付けていません。支払う金額を入力してください。 |
| `offer_pay_partial` | Enter one amount for all {count}. | {count}개 전체의 금액을 입력해 주세요. | {count}点すべての金額を入力してください。 |
| `offer_pay_no_rate` | There's no exchange rate for {currency}. Choose a currency and enter an amount. | {currency} 환율이 없습니다. 통화를 고르고 금액을 입력해 주세요. | {currency}の為替レートがありません。通貨を選んで金額を入力してください。 |
| `offer_pay_rates_failed` | Exchange rates can't be loaded right now. Enter an amount, or ask for their price. | 지금은 환율을 불러올 수 없습니다. 금액을 입력하거나 상대에게 가격을 물어봐 주세요. | 現在、為替レートを読み込めません。金額を入力するか、相手に価格を聞いてください。 |
| `offer_pay_loading` | Loading prices… | 가격을 불러오는 중… | 価格を読み込み中… |
| `offer_pay_hint` | Enter an amount, or ask for their price. | 금액을 입력하거나 상대에게 가격을 물어봐 주세요. | 金額を入力するか、相手に価格を聞いてください。 |
| `offer_pay_ask` | Ask for their price | 상대에게 가격 묻기 | 相手に価格を聞く |
| `offer_pay_asking` | You're sending no price. {name} will see that none was named. | 가격 없이 보냅니다. {name}님에게 제시된 가격이 없다고 표시됩니다. | 価格なしで送ります。{name}さんには、価格の提示がないと表示されます。 |
| `offer_pay_name` | Name a price | 가격 제시하기 | 価格を提示する |
| `trade_buy_for` | Buy for {price} | {price}에 구매하기 | {price}で購入する |
| `trade_buy_name_price` | Name your price | 원하는 가격 제시하기 | 希望価格を提示する |
| `trade_buy_offer` | Offer to buy | 구매 제안하기 | 購入をオファーする |
| `offer_card_no_price` | No price named. | 제시된 가격이 없습니다. | 価格の提示はありません。 |
| `offer_card_no_price_note` | No price named. Check the note. | 제시된 가격이 없습니다. 메모를 확인해 주세요. | 価格の提示はありません。メモを確認してください。 |
| `offer_accept_nothing_title` | Accept and get nothing back? | 아무것도 받지 않고 수락할까요? | 何も受け取らずに承諾しますか？ |
| `offer_accept_nothing_desc` | You give {give} and get no objekts and no money. | 오브젝트 {give}개를 주고, 오브젝트도 돈도 받지 않습니다. | Objektを{give}点渡し、Objektもお金も受け取りません。 |
| `offer_accept_nothing_pay_desc` | You give {give}, pay {amount} and get nothing back. | 오브젝트 {give}개를 주고 {amount}을(를) 지불하며, 받는 것은 없습니다. | Objektを{give}点渡して{amount}を支払い、受け取るものはありません。 |
| `offer_accept_nothing_counter_hint` | To name a price, choose Counter. | 가격을 제시하려면 역제안을 눌러 주세요. | 価格を提示するには、「対案を出す」を押してください。 |
| `offer_next_pay` | Pay {name} {amount} outside the site, if you haven't yet. We can't see payments. | 아직 지불하지 않았다면 사이트 밖에서 {name}님에게 {amount}을(를) 지불해 주세요. 결제는 확인할 수 없습니다. | まだの場合は、サイトの外で{name}さんに{amount}を支払ってください。支払いは確認できません。 |
| `offer_next_agree_payment` | Agree on payment with {name} before you send. They pay {amount} outside the site, and we can't see payments. | 보내기 전에 {name}님과 결제를 정해 주세요. {name}님이 사이트 밖에서 {amount}을(를) 지불하며, 결제는 확인할 수 없습니다. | 送る前に、{name}さんと支払いについて決めてください。{name}さんがサイトの外で{amount}を支払い、支払いは確認できません。 |

## Workflow follow-up

- Archive this change after 6.5 is recorded, and before `offer-shows-the-ask` and `trade-sets` are archived.
