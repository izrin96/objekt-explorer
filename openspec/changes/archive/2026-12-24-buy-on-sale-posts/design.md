# Design

## Context

See proposal.md for the why. Read at `cf4087b8`. Paths: `web/` is `apps/web/src/`, `offers/` is `web/features/offers/`.

- The top-up is one `useState` in `offers/builder/form.tsx:109`, with its pure steps in `offers/builder/draft.ts:32-94`. The asking total is worked out on every render (`form.tsx:273`) and never stored.
- `salePrices[slug]` holds a sale post's prices and currency. It is missing for a sale list with no currency. `chosen.type` (`builder/post-choice.ts:12-19`) still says "sale" for one.
- The server takes a top-up only in a code that has a rate (`packages/api/src/lib/offer-rules.ts:115-125`). `createOffer` reads the rates itself, so a rates read that failed in the browser does not stop it.
- The builder's rates come from `useCurrency` (`web/features/settings/use-currency.ts`), a browser query no loader prefetches. Until it answers, and when it fails, `codes` is `["USD"]` and `currency` is USD, whatever the sender prefers. The hook does not say which of the two it is.
- Below `lg`, the page already stacks You give, You get, the top-up, the note (`form.tsx` maps `["give", "get"]`, and `builder/layout.tsx` turns the column into `contents`). So the money already follows You get on a phone. The main spec says You get comes first; the delta corrects it.
- `report-help-and-reporter-note` is open and modifies "Next-step states" in `web-verified-trades`.

Words used here: a **purchase** (`buying` in code) is an offer whose Offer on is a sale post, whose You give is empty, and which is not a counter. A **fill** is a total the site may put in the amount.

## Goals / Non-Goals

**Goals:** one state for the money that a table can describe and tests can cover; no effect that copies the total into state; one sum that the two later changes can reuse; no server change.

**Non-Goals:** see proposal.md.

## Owner decisions and defaults

Owner, 2026-12-24: the money fills itself on a pure buy and follows the picks until edited; with no amount to offer, the buyer types one or presses "Ask for their price", and the seller's card says no price was named; the button reads "Buy for $6.00" or "Name your price", the page "Offer to buy", the last button "Send offer". The owner has also seen and accepted "Offer to buy" on an objekt opened from a strip's tile, where the price is not known.

Defaults taken for the owner, open to change: what counts as a purchase; the money's place on desktop; never filling a partial total; a filled amount is no draft; the payer on a Buy post; the two trade-page lines with no paid state; the confirmation when accepting for nothing; no payment methods.

Defaults added here: an amount the site filled goes when You give gets its first objekt, and one the sender typed stays (Decision 2); a followed amount goes blank when the currency changes (Decision 2); a counter that only gives objekts starts with the other person paying (Decision 6).

## Decisions

### 1. The followed amount is worked out, not stored

The builder stores only what the sender did. While they did nothing, the amount shown is the fill of the current render.

| Alternative | Why not |
| --- | --- |
| Copy the total into state with an effect | Two sources of truth; a render shows the old number; it must guard against overwriting a typed one |
| Put the amount in the link | Prices go stale in a URL, and matches and chat starts have no price |

`TopupState` (`draft.ts`) keeps its fields and gains two flags. `payer` becomes nullable: null means neither the sender nor a near match has set it.

```ts
edited: boolean;
asked: boolean;
payer: TopupPayer | null;
```

New pure module `offers/builder/money.ts`, with `money.test.ts` beside it:

```ts
type Fill = { amount: number; code: string };
type CurrencyStart = { currency: string; status: "ready" | "loading" | "failed" };
type MoneyContext = {
  buying: boolean;
  fill: Fill | null;
  start: CurrencyStart;
  payerStart: TopupPayer;
};
type MoneyView = TopupValue & {
  place: "pay" | "topup";
  following: boolean;
  asked: boolean;
  loading: boolean;
};
currencyStart(saleCurrency: string | null, codes: readonly string[], rates: RatesStatus, preferred: string): CurrencyStart;
fillOf(total: AskingTotal | null, sendableCopies: number, codes: readonly string[]): Fill | null;
moneyView(t: TopupState, c: MoneyContext): MoneyView;
```

`fillOf` returns null unless there is at least one sendable copy, `total.counted` equals the number of sendable copies, the currency has a rate (`totalTopupCode`), and the amount is above 0 and at most `TOPUP_MAX`. A list price can be 0, and the server refuses a top-up of 0. Comparing with the sendable copies, not with `total.count`, also covers a pick whose price is unknown.

`useCurrency` also returns `rates: RatesStatus`: "ready" once it has data, "loading" while pending (its retries included), "failed" on an error with no data. `currencyStart` gives the currency a blank amount starts in, by the first line that fits:

1. The sale post's code is in `codes`: that code, ready. USD always is, so a USD post waits for nothing.
2. The rates are loading: loading.
3. The post has a currency and the rates failed: that code, failed.
4. Otherwise (no rate for the code, a list with no currency, or no sale post): the sender's own currency, ready.

`moneyView` feeds everything that reads the money today: the section, `sendGate` and `offerInput`. An unset currency is `start.currency`, in the top-up too. A followed amount always reads in the fill's code, or in `start.currency` when blank; a currency left in the state never shows there.

### 2. States and events

Stored state, and what it shows:

| State | Fields | In a purchase ("You pay") | Otherwise (top-up) |
| --- | --- | --- | --- |
| Off | `on: false`, not `edited`, not `asked` | **Following**: the fill, or blank | Closed |
| Open | `on`, no amount, not `edited` | Following | Open and blank |
| Typed | `on`, `edited`, an amount, payer "from" | The sender's amount and currency | Open with that amount, "You pay" picked |
| Typed for them | `edited`, payer "to" | Following. The stored amount stays out of sight | Open with that amount, "{name} pays" picked |
| Emptied | `edited`, no amount, payer not "to" | Blank in the chosen currency, not following | Open and blank if `on`, else closed |
| Asked | `asked`, `on: false` | The "no price is sent" line; no money is sent | Closed |

Events. "Shown" means the current `MoneyView`.

| Event | Function | Result |
| --- | --- | --- |
| Picks, prices, rates or sendability change | none | Following: the new fill, or blank. Every other state: no change |
| Matches or one objekt arrive by prefill | `initialTopup` | Off, so a purchase fills at once. A near match with a payer: Open. A counter's top-up: Typed, or Typed for them |
| Sender changes the amount | `editAmount` | Typed, keeping the shown currency and payer. The same number as shown: no change |
| Sender empties the amount | `editAmount` | Emptied; in a purchase also closed and with no payer (see What is cleared). It does not refill by itself |
| Sender changes the currency | `editCurrency` | A followed amount goes blank: Emptied, in the new currency. A typed one stays. The same code: no change |
| Sender picks who pays | `pickPayer` | Only the payer changes. A purchase has no such choice |
| "Use {amount}" | `takeTotal` | In a purchase: Off, so it follows again. Otherwise: Typed with the fill, paid by the sender |
| "Ask for their price" | `askPrice` | Asked |
| "Name a price" | `namePrice` | Off |
| You give gets its first objekt, by the picker, a near match or Undo | none | The top-up column of the States table: a filled amount is gone, since it was never stored; a typed one stays |
| You give loses its last objekt | none | The purchase column of the States table |
| Offer on changes | `postChanged` | Asked: Off. Emptied: `edited` and the currency are cleared, so it is Off, or Open if `on`. A blank top-up a near match had opened is closed in a purchase. Typed: it keeps the currency it shows, also one the sender never chose. Following reads the new post by itself |
| Add a money top-up | `toggleTopup(on)` | Open, or Typed when it still remembers a number, as today |
| Remove top-up | `toggleTopup(off)` | Off, remembering amount, currency and payer, as today |
| A near sell match is added | `topupForNear` | Open with "{name} pays", also from Asked, Emptied, and a blank top-up left open in a purchase. Typed, or a top-up already open in a swap: no change |
| A near buy match is added | `topupForNear` | In a swap: as a near sell, with "You pay". In a purchase it only adds its reason: a typed amount, an emptied one and an asked price stay |
| Remove matches | `topupWithoutNear` | As today, and the payer goes back to null |
| Undo | `topupRestored` | As today: it brings back a top-up a near match had opened, by the rules of `topupForNear`, and opens nothing else |

What is cleared: `askPrice`, `namePrice`, and `takeTotal` in a purchase clear the amount, the currency, the payer, `on` and `edited`; emptying the amount or changing a followed currency does the same, then sets `edited` and the currency. A near buy stays with `on` and payer "from" (`blankPurchase`), so a give still leaves the top-up open with its reason; a near sell goes, since its objekt has left You give. Only Remove top-up remembers a number.

Edge cases, all from the rules above:

- **A payment the other person was to make:** give an objekt, type 5,000 with "{name} pays", take the objekt out. "You pay" follows the picks as if nothing was typed. Give an objekt again and 5,000 with "{name} pays" is back. Anything the sender does in "You pay" in between (an amount, a currency, "Use", "Ask") replaces it.
- **No rate:** the fill is null. The amount is blank in the sender's currency, the line shows the total in the seller's code, and a hint says why.
- **Rates still loading:** the placeholder of Decision 3, and Send is blocked. In a top-up, which has no placeholder, `editAmount` leaves an unset currency unset while they load, as today. So a number typed early is never stored as USD.
- **Rates failed:** no fill and no "Use". The hint says exchange rates can't be loaded right now. Both ways to send work: an amount in the seller's currency, because the server checks it against its own rates, and "Ask for their price", which sends no money. If the server has no rate for the code either, it refuses with today's top-up message. If the rates arrive later, a followed amount fills.
- **A total of 0 or above the limit:** blank, with the plain hint "Enter an amount, or ask for their price."
- **Copies at different prices:** by serial, each pick has its own price. An any-copy pick with hidden serials has no single price, so there is no fill.
- **A pick that can't be sent:** left out of the total and of the count. Send is already blocked until it is removed.
- **A sale list with no currency:** still a purchase, always blank, in the sender's currency.

`payHint(total, sendableCopies, fill, saleCurrency, start)` picks the hint for a blank amount, first match wins: no hint with no sendable copy; the plain one when there is a fill (the sender emptied the field); failed rates; no rate; no copy priced; some priced; else the plain one.

Why a currency change blanks a followed amount: 9,000 KRW turned into 9,000 USD would be a price nobody chose.

Why a filled amount goes when a swap starts: the site would otherwise put money into a swap that nobody entered. Arriving from an objekt puts the get side first, so every swap built that way would start with the full price on top. In the 14 days to 2026-12-24, on sale posts that take swaps, 515 swap offers named no money and 2 did. "Use {amount}" stays beside the total under You get, so keeping the money is one press.

### 3. The section

`offers/builder/pay.tsx` draws "You pay". It shares the amount and currency fields with `Topup`, taken out of `topup.tsx` as `MoneyFields`. `Topup` itself does not fit: it has a payer choice, a Remove button and a closed state, and a flag for each would leave two components in one file.

The asking-total line moves out of `side-column.tsx:57-94` into `builder/asking-total-line.tsx`, drawn by "You pay" in a purchase and by You get otherwise. In "You pay", the line and the hint sit in one `role="status"`, so a change after the picker closes is announced.

It sits where `Topup` sits now, so desktop and phone need no layout change. "Use {amount}" replaces "Offer {amount}", which read like Send. The button no longer offers a partial total, anywhere.

While the partner's lists load, `chosen` is null, so the page can't yet tell a purchase. The route's loader already reads each list the link names (`web/features/trade/offer-loader.ts:70-80`). It will return which are sale lists, and `startsOnSale` (`offer-link.ts`) turns that into `request.onSale`, when the link has no `counter` and no `match`. With it, the page shows the title and a placeholder from the first frame, and blocks Send. The same placeholder stays while `start` is loading. Without it (chat, a row, a post with matches), the page shows today's title until it knows.

### 4. "No price named" needs no new data

The offer view says who sent it, both sides, the money, and the post's name and slug. It does not say whether that post is a sale list. The recipient owns the post, and their browser already holds their own lists with types (`useUserLists`), so the card looks the slug up there.

| Alternative | Why not |
| --- | --- |
| Add the list type to the offer view | A server change for something the browser knows. Only the sender's card would gain, and it does not need the line |
| Store "asked for a price" | A migration, and the contract rules one out |

What it can't tell: whether the buyer pressed "Ask for their price", or sent from an old tab, or simply left the money out. So the line states only what is true of all three: "No price named." With a note it adds "Check the note.", since 74 of 109 such offers carried one. If the seller deleted the list, no line shows. If the post now leads with another list, the line follows that list's type.

### 5. Entry points

| Entry | Label | Price comes from |
| --- | --- | --- |
| Objekt from the "+N" sheet of a sale list | "Buy for {price}" for one price above 0 and no QYOP copy, else "Name your price", also when the list has no currency | The sheet's own item (`price`, `qyop`) and the list's currency |
| Objekt from a sale strip's tile or a rule tile | "Offer to buy" | Not known: the feed sends no price |
| Market listing's ⋯ menu | "Buy for {price}" or "Name your price" | The listing (`listingPrice`) |
| Objekt from a have list | "Make offer for this objekt" | |
| Near match | "Make offer with it" | |
| Row's Make offer, chat | "Make offer" | A row can cover several posts |
| Post's ⋯ menu and the sheet's footer | "Make offer on this post" | It opens empty or with several objekts, so it has no one price |

One pure function, `buyLabel(price)`, words the first three: an amount, null for "no single price", undefined for "not known". It words an amount of 0 like null, since 0 can't be sent. Only a tile passes undefined. No link changes. The offer page always reads its own prices, never the label's.

### 6. Who pays

`payerStart` is "to" on a Buy post (`offerOn.gives` is an object with `buy`, which also covers a partner with only Buy posts), and in a counter that gives objekts and asks for none. The second case is how a seller answers "Ask for their price"; today that top-up starts with the seller paying. Everywhere else it is "from". Typing an amount fixes the payer shown, so it can't flip under a number.

On a Buy post the top-up stays closed and keeps its name. Such a post holds no price to fill, and some holders give for free.

### 7. Trade page and Accept

`nextStep` adds `pay: "you" | "them" | null` to `yourTurn` and `theirTurn`: "you" when the viewer pays, in both; "them" on `yourTurn` only. The banner words it in `next-step-text.ts`. On Your turn it is a line of its own under the body. It repeats after the money was sent, because nothing records that it was. Hence "if you haven't yet".

The line is an ADDED requirement: modifying "Next-step states" would undo, or be undone by, `report-help-and-reporter-note`. "Next-step banner" says the card holds "one line of body", and no other open change modifies it, so the delta does. Its text is over the length limit for a requirement, so the parts on tone and on where to send move, unchanged, to two ADDED requirements.

`bringsNothing(offer)` sits beside `isLopsided` and opens the same dialog with other words. It is true when the recipient gets no objekt and is not paid.

### 8. The seam for the later changes

The sum moves to `packages/api/src/schemas/asking-total.ts`, where the web already finds pure code it shares with the server (`trade-step.ts`, `price-history.ts`). `currencyDigits` moves to `packages/lib/src/currency.ts` with it.

```ts
export type AskPart = { copies: number; totalCents: number | null };
export type AskingTotal = { amount: number; counted: number; count: number; currency: string };
export function centsShown(amount: number, currency: string): number;
export function askPart(ask: CollectionAsk, copies: number, currency: string): AskPart;
export function sumAsks(parts: readonly AskPart[], currency: string): AskingTotal;
```

`totalCents` is what all the copies of the part ask together, never the price of one, so `sumAsks` adds it once. Null means there is no single price.

- **`trade-sets`** replaces the parts of a set's picks with one part, `{ copies: size, totalCents: centsShown(price) }`, in the web's `askParts`. `fillOf`, `moneyView` and the line need no change.
- **`offer-shows-the-ask`** builds the same parts on the server in `createOffer`, from the entries it already reads, and stores the sum. `sumAsks` returns a result even when nothing is priced, so it can store how many copies had no price. Its verdict goes beside `TopupText` in `offer-body.tsx`. It never meets "No price named.", which shows only with no money. Its draft moves the summing loop and `currencyDigits` itself. This change ships first and does both, so its `askOfPicks` calls `sumAsks`.

The delta drops the old sentence that the offer card shows no total, so that change can add its line without contradicting this one.

## Risks / Trade-offs

- [A buyer sends without reading a filled amount] → The amount sits next to Send with its total, the offer is no payment, and the seller still has to accept.
- [The button says "Buy for $6.00" and the page picks a copy at no price] → The sheet folds a collection's copies and does not mark unpriced ones. The page shows that copy's own price or a blank, never the button's number.
- [A range reads "Name your price", then the page fills the price of the copy it picked] → This follows the owner's wording. The buyer can edit the amount or pick another copy.
- [Prices are read again when stale, so a followed amount can change on screen] → It is the seller's current price, the line beside it changes too, and the change is announced.
- [Requiring an amount or a press loses offers that had neither] → "Ask for their price" is one press. 42 of 109 such offers were accepted, so it stays open.
- [Gifts get one extra press at Accept] → Only when nothing at all comes back.
- [A buyer who wants to pay and swap loses the filled amount when they add an objekt] → The rare case by far (2 of 517). The total and "Use {amount}" stay under You get, and a typed amount stays.
- [With failed rates, the server may still refuse the seller's currency] → Only when it has no rate for it either. The offer is kept, and "Ask for their price" still sends.
- [The title changes when a swap starts] → Focus does not move, and the button below keeps its name.

## Migration Plan

One web deploy. No migration, no worker rebuild, no new request field. Links are unchanged. A tab opened before the deploy keeps the old page and sends what the server already takes. Rollback is the previous web image.

This change ships before `offer-shows-the-ask` and `trade-sets`.

## As built

- **Undo after Remove matches** opens the near match's top-up through `topupForNear`, so it is always blank. A number the sender had removed in between does not come back with the other person as payer.
- **The near reason** shows in "You pay" for a buy match only. A sell match's reason is about an objekt that has left You give.
- **No error on leaving a blank amount**, in "You pay" and in the top-up. The line appeared on mousedown and moved the payer choice, so the first press on "{name} pays" missed; the top-up had this before this change. Editing the amount and pressing Send still show it.
- **`useCurrency`** reads "failed" from `isFetched`, not from the query's status: a refetch after a failure returns the query to pending, and mounting the fields starts one.
- **`moneyView().loading`** is also true in a top-up, for `editAmount`. Send waits for it only in a purchase. While the partner's lists load, Send waits in any offer with an empty You give, since Offer on may still turn out to be a sale post.
- **`startsOnSale`** is false with a bare `post` too, since such a link opens with matches.
- Left as it is: after an amount typed with "{name} pays", a purchase whose amount is blank shows its error without a press on Send.
- **When the partner's lists can't be read,** the page keeps what the link said about the post, so "You pay" stays and an offer can't leave with no money by accident.
- **Code review** against `09afca3d`: the spec side found six ways the money could go wrong in rare orders of events, all fixed with a test each: a purchase that could be sent before the lists loaded; a near buy that lost its reason, or refilled an emptied amount; a near sell that kept "You pay" on a blank top-up; a typed amount that changed currency with the post; and a hidden "{name} pays" amount that was not counted as a draft. A blank top-up the sender opened stays open after a purchase; the spec now says so.
- **Comment pass** on `7e32d8b1..HEAD`: 7 of 9 comments deleted, 7 `MUST KILL`. Fixed: `centsOf` is `centsShown` again, the guessed currency has a name (`currencyIsGuess`), the card test's fixture is `noPriceOffer`, and the blur trap moved to `apps/web/docs/offers.md`. Left open, with the reason:
  - `MoneyFields`, reserve space for the error line: a blank line would stand under every amount, and nothing shows an error on blur any more.
  - `SalePrice`, named states for null and undefined: `buyLabel` is the one reader that tells them apart, in three lines, and its tests name both.
  - `AskPart.totalCents`: `offer-shows-the-ask` and `trade-sets` are planned on this name. A test pins that the total is added once.
  - `AskingTotal.counted` and `count`: names from before this change.

## Local proof

2026-12-24, at 1440 and 390 px, on a throwaway copy of the local database with two test accounts. The owner approved the copy.

- **Ways in:** from the sheet, one price reads "Buy for ₩4,500"; a range, QYOP, no price and a price of 0 read "Name your price". A strip tile reads "Offer to buy", a have post "Make offer for this objekt", a Market listing "Buy for $6.00". From the sheet and from Market, the page opens filled.
- **Events:** every row of the table was done by hand, focus included, except two that only the tests cover: a prefilled counter top-up, and a near buy added while Asked.
- **Swaps:** a give takes a filled amount away and leaves a typed one; the "they pay" amount goes out of sight and comes back; Remove matches then Undo closes the top-up again, and reopens one a near match had opened.
- **Rates:** held back, a KRW post shows the placeholder with Send disabled, and a USD post is ready. Blocked, the hint names the rates, a typed amount and "Ask for their price" both allow sending. When they come back, the amount fills. Sending in that state was not tried.
- **Posts:** no rate (BTH), an alias (NTD, shown as TWD), no currency, hidden serials at two prices, a have post, a Buy post, and a link without `postId`.
- **Leaving:** no question on an untouched page or after focus and blur; a typed amount asks.
- **Sent on the copy:** no price, no price with a note, ₩4,500 as filled, and money the wrong way round. The seller's card, the Accept dialog, Counter's payer and the trade page as both people read as the specs say.
- **First frame**, on a slow network: the title and "You pay" from the start, never "Add a money top-up".
- **Korean and Japanese:** nothing cut off on the offer page and the trade page. The Accept dialog and the buy buttons were checked in English only.
- **After the code review,** on the same copy: with the partner's lists held back, "You pay" shows the placeholder and Send is disabled; with the read blocked, "You pay" stays, blank, and Send asks for an amount. A near buy added over an emptied amount leaves it blank and says why; Ask, Name a price and a give after it each keep the reason. A blank top-up opened by hand, then a near sell, picks "{name} pays". ₩5,000 for them to pay, hidden by a purchase, asks before leaving. The copy was then dropped and its cache emptied.

## Production

Deployed by the owner on 2026-12-24 at 14:50 UTC, web image `87ab4427`, both containers healthy. Looked at minutes later, signed in, without sending: a sale post's sheet reads "Buy for €2.50"; the page opens as "Offer to buy from …" with "You pay" filled at 2.5 EUR and the line "Asking total: €2.50 ≈$2.67"; Cancel leaves without a question. Nothing overflows at 1440 or 390 px. No new Sentry issue.
