# Design

Line numbers are at `cf4087b8`. `api/` is `packages/api/src/`, `offers/` is `apps/web/src/features/offers/`. `buy-on-sale-posts` and `trade-audit-fixes` shipped first and moved lines: find the code by name.

## Context

- `createOffer` already holds what it needs for You get. `allowedEntries` (`api/services/offer/core.ts:344-393`) loads each asked entry's ratio and price; `checkItems` (`api/services/offer/items.ts:80-151`) returns the copies the partner can spare, and `createOffer` drops that result (`index.ts:215`).
- The want ratio is read nowhere in the offer code.
- `trade-audit-fixes` gives each shown pick the ratio its copy has on the list under Offer on (`itemsOnList` and `pickOnPost`, `offers/builder/post-items.ts`), however it was picked. An any-serial item still carries its first entry's ratio, even when its copies ask different ones.
- Offers have no public route: `/api/v1` does not serve them.

## Goals / Non-Goals

**Goals:** one sum, used by the builder and by the server; a number that stays true after the post changes; a neutral line.

**Non-Goals:** see the proposal.

## Where each choice comes from

| Owner decisions (2026-12-24) | Defaults (the owner may change them) |
| --- | --- |
| The recipient sees the comparison | No ratio counts as 1, and the line needs at least one ratio |
| The number is stored at Send | Gives that are not on Want count |
| Nothing is ever refused or blocked for the number | No line with ratios on both sides, mixed any-serial copies, a sale post, a counter |
| | The top-up is named; neutral tone; totals on `offer`, not a value per item |
| | Different currencies give no verdict |

Choices made here: the want-side rules (Decision 3), recipient only (Decision 7), "single price" and "You asked $12.00" as wording (Decision 6).

## Decisions

### 1. One pure function: `askOfPicks`

New `api/schemas/offer-ask.ts`, beside `schemas/asking-total.ts` from `buy-on-sale-posts`, with no database, environment or i18n import. It cannot live in the web, because the server stores its result. What only the server needs (`wantRatiosOf`, `sentPicks`, `askColumns`, `askView`) goes into `api/lib/offer-ask.ts`.

```ts
export type AskPick = Pick<CandidateItem, "collectionSlug" | "objektId" | "ratio" | "ratioVaries"> & {
  count: number;
};

export type WantRatios = Record<string, { ratio: number | "mixed"; wantCount?: number }>;

export type PostAsks = { kind: "have" } | { kind: "sale"; prices: SalePrices[string] };

export type OfferAsk =
  | { kind: "count"; asked: number; given: number }
  | { kind: "wants"; wouldGive: number; asked: number }
  | { kind: "money"; amount: number | null; currency: string; noSinglePrice: number; count: number };

export function askOfPicks(i: {
  get: readonly AskPick[];
  give: readonly AskPick[];
  asks: PostAsks;
  wants: WantRatios | "unknown" | null;
}): OfferAsk | null;
```

- **What the types mean.** A pick carries its own terms on the post: `ratio`, or `ratioVaries` for an any-serial pick whose copies differ; with neither it asks 1. `WantRatios` is by collection slug. "mixed" occurs only when rules alone want a collection and their ratios differ; `wantCount` exists only for wants added by hand. On a Buy post, on no post and in a counter the function is not called. `wants` is null when the post has no Want that takes swaps, or the offer gives nothing. It is "unknown" while the Want's ratios load and when that read failed; the result is then null on a have post.
- **Callers pass only what can be sent.** The builder leaves out blocked picks, as the asking total does. The server has refused them by then.
- **Numbers.** Each pick becomes a unit, `{ copies, ratio: number | "mixed" | null }`. `null` is "no ratio" and adds 1 per copy.
- **Money.** Each pick becomes an `AskPart` through `askPart`, and `sumAsks` adds them. Both come from `buy-on-sale-posts`, which uses them for the asking total and the amount it fills, so the asking total, an amount filled from it and the stored total cannot differ. A total of 0 is stored as 0, though that change never fills it. `amount` is null when `counted` is 0; `noSinglePrice` is `count - counted`, in copies. The lookup `askOf(prices, pick)` moves from the web's `asking-total.ts` into `schemas/asking-total.ts`, since the server needs it too. With nothing under You get the result is null: there is no ask, and `sumAsks([])` would give a currency with neither an amount nor an unpriced copy, which `offer_ask_money_complete` refuses.

*Rejected:* the client sends its number (it can be forged or stale); a second function on the server (they would drift).

**Cases.** Each row is a test. The post is a have post and the offer is not a counter unless the row says so.

| # | You get | You give | Result | Builder shows |
| --- | --- | --- | --- | --- |
| 1 | 2, 2, none | 2 with none | count 5, 2 | They ask 5 for these. You give 2. |
| 2 | any × 2, all copies at 2 | nothing | count 4, 0 | They ask 4 for these. You give 0. |
| 3 | one at 2 | nothing | count 2, 0 | They ask 2 for this. You give 0. |
| 4 | none, none | 1 with none | null | nothing |
| 5 | one at 2 | one not on Want | count 2, 1 | They ask 2 for this. You give 1. |
| 6 | 1 with none | X at 3 | wants 3, 1 | They'd give 3 for this. You ask for 1. |
| 7 | 1 with none | X at 3, Y with none | wants 4, 1 | They'd give 4 for these. You ask for 1. |
| 8 | nothing | X at 3 | wants 3, 0 | They'd give 3 for this. You ask for 0. |
| 9 | A at 2 | X at 3 | null: both sides | nothing |
| 10 | A at 2, any × 1 over 2, 3 and none | anything | null: mixed | nothing |
| 11 | any × 1 over 2, 3 and none | X at 3 | null: both sides | nothing |
| 12 | none | X by hand with none, and by a rule at 2 | null: by hand wins, so no ratio | nothing |
| 13 | none | X by two rules, at 2 and 3 | null: mixed | nothing |
| 14 | none | X by two rules, both at 2 | wants 2, 1 | They'd give 2 for this. You ask for 1. |
| 15 | 5 with none | a set of 4 under a set rule at 2 | wants 8, 5 | They'd give 8 for these. You ask for 5. |
| 16 | 1 with none | X × 4, wanted 3 times at 2 | wants 7, 1 | They'd give 7 for these. You ask for 1. |
| 17 | A at 2 | X, `wants: "unknown"`: loading, or the read failed | null | nothing |
| 18 | A at 2 | nothing, `wants: null` | count 2, 0 | They ask 2 for this. You give 0. |
| 19 | #12, at 2 on "doubles" and none on "grails", offer on "grails" | 1 | null: that post's ratio | nothing |
| 20 | sale: 6.00 and 4.00 USD | anything | money 10.00 USD, 0 of 2 | the asking total, as today |
| 21 | sale: 6.00, QYOP, no price | anything | money 6.00, 2 of 3 with no single price | as today |
| 22 | sale: any × 2 over 5.00 and 8.00 | anything | money null, 2 of 2 with no single price | as today |
| 23 | sale post that takes swaps: 5.00 | X at 2 | money 5.00; never `wants` | the asking total only |
| 24 | counter, Buy post or no post: not called | X at 3 | nothing kept | nothing |
| 25 | sale: nothing | X | null: nothing is asked | nothing |
| 26 | 1 with none | X × 2, wanted twice by hand, at 2 and at 3 | wants 6, 1: the highest | They'd give 6 for these. You ask for 1. |

A top-up changes only the words (Decision 5).

### 2. The builder reads each pick's ratio from the post's own item

*Changed at build, 2026-12-25.* The plan was a second map by list, `haveRatios`, since a pick then kept the ratio of whichever list it was picked from. `trade-audit-fixes` solved that part with `perList`, so a map would send the same ratios twice. Only the any-serial item was still wrong.

- **One rule for a copy's entry.** `entryCovering`, in `api/lib/offer-entry-ratio.ts`: the entry naming the copy, else the list's whole-collection entry. The prices (`saleAsksOf`), the whole read, `perListOf` and `createOffer` all use it, so the chip, the line and the stored number cannot differ.
- **An any-serial item.** `anyRatioOf` gives `ratio` when every copy it can take asks the same, one with none counting as different, and `ratioVaries` when they do not. Both go on `CandidateItem` and on `perList`'s `any`.
- **An old tab** ignores `ratioVaries`, finds no `ratio` and shows no chip.
- **A pick kept in a counter** gets no chip: the partner's own offer set its terms.
- **A suggested any item** (`itemsOnLists`) carries no ratio: the builder has it as soon as it reads the post's items.

### 3. The want side

- **Read.** `giveWantedOptions` already asks for the gives against the post's Want, and `wantListOf` (`picker/shared.ts:250`) already joins the list and its entries. It also selects `list_entries.ratio`, `lists.ratio`, `lists.match_have` and `list_rule.ratio`, the last through one left join on a primary key. `mine.ts` returns `wantRatios` beside `wantCounts`. No new request.
- **By hand beats a rule**, with or without a ratio of its own. That is the "most specific wins" order the app uses for an entry over its list. Rules have no order among themselves, so when they differ there is no line, as with mixed copies.
- **Several rows by hand that differ** give the highest, a row with none counting as 1. `lib/want-count.ts` and Trade's tiles do the same.
- **A set rule's ratio is per objekt.** Its dialog says so.
- **Want count.** The ratio applies up to the count, and each further copy counts as 1. It already carries "They want 3" (`want-count`). *Rejected:* counting it as 0, which would treat it worse than a give that is not on Want at all.
- **A Want for selling only** (`match_have` false) gives no ratio. Trade hides it there too (`showsRatio`, `api/lib/trade-feed.ts:21`).
- **While the read runs,** the last line of the same post stays (`useHeldAsk`), and none appears where none showed. *Changed after the browser pass, 2026-12-25:* the plan hid the line, but it then left and came back with every give added, about 300 ms on a local server. The new count is never shown before the read, since "They ask 2" could turn out wrong when the give carries a ratio.
- **When the read fails,** neither line shows: it would stay up beside a ratio we could not read. Send works all the same.

### 4. Columns on `offer`

| Column | Type | Holds |
| --- | --- | --- |
| `ask_count` | `integer` | objekts asked for the picks |
| `ask_amount` | `numeric(12,2)` | total of the picks with a single price; null when none has |
| `ask_currency` | `varchar(10)` | the list's currency through `normalizeCurrency`, so "WON" equals "KRW" |
| `ask_unpriced` | `integer` | copies with no single price, 0 when all have one |

All are nullable, with no default and no index: nothing filters on them.

| Offer | `ask_count` | `ask_amount`, `ask_currency`, `ask_unpriced` |
| --- | --- | --- |
| Swap on a have post, result `count` | the number | null |
| Swap where the result is null or `wants` | null | null |
| On a sale post with a currency, asking for something, whatever it brings | null | set, `ask_amount` null when nothing is priced |
| On a sale post with no currency | null | null |
| Asks for nothing, on a Buy post, or on no post | null | null |
| Any counter | null | null |
| Sent before this change | null | null |

Checks:

- `offer_ask_count_positive`: `ask_count > 0`
- `offer_ask_one_kind`: `ask_count IS NULL OR ask_currency IS NULL`
- `offer_ask_money_complete`: `(ask_currency IS NULL) = (ask_unpriced IS NULL) AND (ask_amount IS NULL OR ask_currency IS NOT NULL) AND (ask_currency IS NULL OR ask_amount IS NOT NULL OR ask_unpriced > 0)`
- `offer_ask_money_range`: `ask_amount >= 0 AND ask_unpriced >= 0`. Zero is allowed: a list price can be 0.

A failed check would refuse an offer, which this change must never do. So one pure mapper, `askColumns(ask)`, builds the four values. It returns all nulls for a total above `TOPUP_MAX` or below 0 (the API took negative prices until June 2026), and its tests cover every row above.

`ask_count` is `integer`, not `smallint`: 200 picks at 5 fit either, but a set's number has no limit yet.

*Rejected:* a price on `offer_item` (a set's price belongs to no single objekt, and it would tie a price to a hidden copy); `jsonb` (no checks); reading the post when the card opens (a price raised later would read as "below your price").

**How the server gets the numbers**, in `createOffer`, after `checkItems` and before `checkMessageRate`:

1. Entries: the `allowedEntries` rows whose `listId` is `stored`. No read.
2. Copies: the get side's `counted` from `checkItems`, plus the get items named by serial, which it just checked. Together they are the spare copies the builder's any-serial item covers. `sentPicks` gives each ask its ratio from these two. No read.
3. The want ratios, one read, only when a get pick carries a ratio, the offer gives something and the post has a Want. It is needed to see "ratios on both sides"; without it the card would show a number where the builder showed none. It is one query on the Want's entries for the given collections (at most 200). 163 posts carry a ratio, so it runs rarely.
   If this read fails, the error is logged, `wants` is "unknown", no number is stored and the offer is sent. The read runs before the transaction opens, so its failure cannot abort it. `wantsOrUnknown(read)`, in `lib/offer-ask.ts`, turns a rejected read into "unknown", so a test covers it without a database.
4. `askColumns(askOfPicks(…))`, and all nulls inside the transaction when `effect` is `"counter"`.

A counter is judged by `effect`, not `input.counters`. An offer made from Trade while the partner's own offer is open becomes a counter: its sender saw the line, and the card stays silent.

The builder's data can be 30 seconds old. If the owner edits in between, the server's number wins.

### 5. The builder's words

Each line sits under the side that "these" names: what they ask under You get, where the asking total sits on a sale post, and what they'd give under You give. A plain `<p className="text-sm text-pretty">`, with no colour, icon or live region, like the asking total's text. `AskingTotalLine` does not fit: it holds an amount and a button.

A line is two sentences, joined by `offer_ask_line`.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_ask_line` | {first} {second} | {first} {second} | {first}{second} |
| `offer_ask_they_ask` | They ask {count} for these. | 상대가 이것들에 {count}개를 요청합니다. | 相手はこれらに{count}点を求めています。 |
| `offer_ask_they_ask_one` | They ask {count} for this. | 상대가 이것 하나에 {count}개를 요청합니다. | 相手はこれ1つに{count}点を求めています。 |
| `offer_ask_you_give` | You give {count}. | 내가 주는 것은 {count}개입니다. | あなたが渡すのは{count}点です。 |
| `offer_ask_you_give_topup` | You give {count} and a top-up. | 내가 주는 것은 {count}개와 추가 금액입니다. | あなたが渡すのは{count}点と上乗せです。 |
| `offer_ask_you_give_only_topup` | You give only a top-up. | 내가 주는 것은 추가 금액뿐입니다. | あなたが渡すのは上乗せだけです。 |
| `offer_ask_you_give_they_pay` | You give {count}, and they pay a top-up. | 내가 주는 것은 {count}개이고, 추가 금액은 상대가 냅니다. | あなたが渡すのは{count}点で、上乗せは相手が支払います。 |
| `offer_ask_they_give` | They'd give {count} for these. | 상대가 이것들에 {count}개를 줄 수 있습니다. | 相手はこれらに{count}点出せます。 |
| `offer_ask_they_give_one` | They'd give {count} for this. | 상대가 이것 하나에 {count}개를 줄 수 있습니다. | 相手はこれ1つに{count}点出せます。 |
| `offer_ask_you_ask` | You ask for {count}. | 내가 요청하는 것은 {count}개입니다. | あなたが求めるのは{count}点です。 |
| `offer_ask_you_ask_topup` | You ask for {count} and a top-up. | 내가 요청하는 것은 {count}개와 추가 금액입니다. | あなたが求めるのは{count}点と上乗せです。 |
| `offer_ask_you_ask_only_topup` | You ask for only a top-up. | 내가 요청하는 것은 추가 금액뿐입니다. | あなたが求めるのは上乗せだけです。 |
| `offer_ask_you_ask_you_pay` | You ask for {count}, and you pay a top-up. | 내가 요청하는 것은 {count}개이고, 추가 금액은 내가 냅니다. | あなたが求めるのは{count}点で、上乗せはあなたが支払います。 |

### 6. The recipient's card

`OfferView` gains `ask?: { kind: "count"; asked: number } | { kind: "money"; amount: string | null; currency: string; noSinglePrice: number }`. The pure `cardAskText(offer)` picks the first row that fits. "Gives" is the objekts the recipient gets.

| The offer kept | It brings | Card |
| --- | --- | --- |
| a number | objekts, or nothing at all | You asked 5, they give 2 |
| a number | objekts and their top-up | You asked 5, they give 2 and a top-up |
| a number | only their top-up | You asked 5, they give only a top-up |
| a number | the recipient would pay a top-up | You asked 5, they give 2 and want a top-up |
| a price | neither objekts nor a top-up | nothing: `buy-on-sale-posts` says no price was named |
| a price, some with no single price | anything else | 2 of 5 had no single price. The rest come to $9.00. |
| a price, all with no single price | anything else | None of these had a single price. / This objekt had no single price. |
| a price | objekts, a top-up in another currency, or one the recipient would pay | You asked $12.00 |
| a price | their top-up alone, same currency | Matches your price / $2.00 below your price of $12.00 / $3.00 above your price of $12.00 |

- **No verdict with objekts in the offer.** Nobody can say what they are worth against a price.
- **"No single price"**, not "no price": an any-serial ask over copies at 5,000 and 8,000 KRW has two.
- **No "≈" for another currency.** Rates move, and an estimate beside "your price" would read as a verdict.
- **"No price named."** `noPriceNamed` in `buy-on-sale-posts` needs no objekts and no top-up; every price line here needs one or the other. So the two never show together. A price we know stays off that card in this version.
- **Its new confirmation**, for an offer that brings the recipient nothing, repeats the card's line: "You asked 5, they give 0" on a have post; on a sale post "You asked $12.00" when the recipient would pay, and nothing when no price was named.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_asked_give` | You asked {asked}, they give {count} | 내가 {asked}개를 요청했고, 상대는 {count}개를 줍니다 | あなたの希望は{asked}点、相手が渡すのは{count}点 |
| `offer_asked_give_topup` | You asked {asked}, they give {count} and a top-up | 내가 {asked}개를 요청했고, 상대는 {count}개와 추가 금액을 줍니다 | あなたの希望は{asked}点、相手が渡すのは{count}点と上乗せ |
| `offer_asked_give_only_topup` | You asked {asked}, they give only a top-up | 내가 {asked}개를 요청했고, 상대는 추가 금액만 줍니다 | あなたの希望は{asked}点、相手が渡すのは上乗せだけ |
| `offer_asked_give_want_topup` | You asked {asked}, they give {count} and want a top-up | 내가 {asked}개를 요청했고, 상대는 {count}개를 주고 추가 금액을 원합니다 | あなたの希望は{asked}点、相手が渡すのは{count}点で、上乗せを希望 |
| `offer_asked_price` | You asked {total} | 내가 정한 가격은 {total}입니다 | あなたの希望価格は{total} |
| `offer_asked_price_match` | Matches your price | 내가 정한 가격과 같습니다 | あなたの価格と同じ |
| `offer_asked_price_below` | {difference} below your price of {total} | 내가 정한 가격 {total}보다 {difference} 낮습니다 | あなたの価格{total}より{difference}低い |
| `offer_asked_price_above` | {difference} above your price of {total} | 내가 정한 가격 {total}보다 {difference} 높습니다 | あなたの価格{total}より{difference}高い |
| `offer_asked_price_partial` | {count} of {total} had no single price. The rest come to {amount}. | {total}개 중 {count}개는 정해진 가격이 하나가 아니었습니다. 나머지 합계는 {amount}입니다. | {total}点中{count}点は価格が1つに決まっていませんでした。残りの合計は{amount}です。 |
| `offer_asked_price_none` | None of these had a single price. | 모두 정해진 가격이 하나가 아니었습니다. | どれも価格が1つに決まっていませんでした。 |
| `offer_asked_price_none_one` | This objekt had no single price. | 이 오브젝트는 정해진 가격이 하나가 아니었습니다. | このObjektは価格が1つに決まっていませんでした。 |

The Korean lines here and in Decision 5 are full 합니다체 sentences. The existing ratio chips ("상대가 이것 하나에 2개를 요청", `ratio_they_ask` and its siblings) keep their noun endings: a chip is a label, and this change does not touch them. Lines with no full stop in English have none in Korean or Japanese.

It is one muted line (`text-muted-foreground text-xs text-pretty`) under the two sides and the top-up, above the note.

### 7. Who sees it, and where

**The recipient only.** They have to look their own ask up; the sender saw the line in the builder. The server leaves `ask` out of the sender's view, as it does `suggestWantedOnly` (`view.ts:213`).

| Surface | Line |
| --- | --- |
| Recipient's full card, at every status | yes |
| Confirmation that Accept opens | yes, repeated, since the dialog covers the card. It opens for the same offers as before |
| Collapsed card, sender's card, trade page, My trades, notification | no: after the accept the terms are agreed |

### 8. Hidden serials

- For a list that hides serials, the builder gets one ratio for a collection or the fact that its copies differ, never an objekt id. Which ratios they are is not sent.
- The offer keeps totals. A mixed any-serial pick leaves no number at all, and its price counts only toward `ask_unpriced`.
- Only the owner reads the stored values. The sender could already work each total out from the builder.

### 9. The plug for `trade-sets`

A set picked whole stands in for its objekts:

| | In the number | In the money |
| --- | --- | --- |
| Set with a number | one unit, `{ copies: 1, ratio: its number }`; its objekts' own ratios are not read | none: a number is for have lists |
| Set with a price | none: a price is for sale lists | one `AskPart`, `{ copies: its size, totalCents: its price }`: one price, none of its objekts unpriced |
| Set with neither | one unit worth its objekts' own ratios added up, the same as one by one | one `AskPart` with `totalCents: null`: its objekts have no single price, whatever each one's own price is |

`trade-sets` adds an optional `sets` to `PostAsks` and changes only the step that turns picks into units and parts. A set with a number also makes the line show. The columns and the card stay as they are; "{count} of {total}" on the card keeps counting objekts.

### 10. Old tabs, old offers, `/api/v1`

- An old tab ignores `ratioVaries`, `wantRatios` and `ask`. Its offers get their numbers all the same, since the server works them out.
- Old offers hold nulls and show no line. Nothing is backfilled: the prices of that moment are gone.
- `/api/v1` does not change. `CandidateItem.ratio` keeps its meaning, but is now absent for a mixed any item.

## Specs

- "Ratio hint in the builder" is the one requirement modified. It loses "or warn about the counts on either side", since the count is now stated.
- `buy-on-sale-posts` rewrites "The asking total" and drops the sentences that forbade storing the total and showing it on the card, so this change does not touch that requirement. Its new "What the asking total is for" says what the builder sends and what the server accepts; both stay true here.
- "Which want ratio a give takes" uses the requirement "Want count" of `web-lists`, which only the active change `want-count` holds today. Its code is on main. Archive `want-count` before this change (task 1.2).

## Risks / Trade-offs

- [The line reads as a rule, and recipients decline more] → neutral words, no colour, Send never blocked. Task 7.5 compares accept rates before and after.
- [The builder and the card differ after an edit within 30 seconds] → accepted: the card is true to the moment of sending.
- [The want read adds a round trip to Send] → only for a ratio pick with gives on a post that has a Want.
- [Stored prices outlive the listing] → they are the owner's own, seen by the owner alone, and go when the offer does.

## Migration Plan

1. **Migration `offer_ask`**, generated by `db:generate`, with `SELECT set_config('lock_timeout', '3s', true);` first, as `20261115164916_offer_post_id` has. Four `ADD COLUMN`s, which only touch the catalogue, and four checks, which scan `offer` once under its lock. Drizzle runs a migration in one transaction, so `NOT VALID` with a later `VALIDATE` would hold the same lock and gain nothing. Task 7.1 reads the table's size first. If the lock is not free within 3 seconds the migration fails with nothing changed; run it again at a quiet time.
2. **Then the web.** Never the other way round: the new build selects and inserts these columns, so every thread and every Send would fail without them. The worker needs no deploy: it names its columns and reads none of these.
3. **Rollback.** Put the old web image back and leave the columns. The old build does not know them, so its offers hold nulls and show no line. Rows written in between keep their numbers, which show again after the next deploy. No down migration.

## Open Questions

1. **Should the recipient also see the want side** ("You'd give 3 for these. They ask for 1.")? Recommended: not yet. It needs one more nullable column, and the want read for every offer that gives something on a post with a Want, instead of only those with a ratio pick. The builder's line shows first whether people use it. Nothing here blocks adding it.

## As built

- 1.1: every place design.md names was found. `askOf` and `ListPrices` were in `offers/asking-total.ts`. Not used: `haveRatiosOf`, the `HaveRatios` type and the builder's `ratioOf`; Decision 2 says why.
- 1.2: `openspec/specs/web-lists/spec.md` does not hold "Want count" yet: `want-count` is not archived, and this change is archived after it. No sentence in the main `web-trade-offers` spec says that an offer keeps no total or that the card shows no price.
- 2.3: a shown copy with both a named and a whole-collection entry on one list now takes the named entry's ratio. It took whichever was added first.
- 5.3: the plan hid the line while the Want's ratios load. It now stays as it was until they are read (`builder/use-held-ask.ts`, Decision 3), and the spec has a scenario for it.
- 7.3: the comment pass deleted 20 of the 21 comments this change added; the lock-timeout one in the migration stays. Names took over what some of them said: `wantCount` (was `count`), `noSinglePrice` (was `unpriced`, which `CollectionAsk` uses for "no price listed"; the column stays `ask_unpriced`), `mayHaveRatiosOnBothSides` and `isWantOnTrade`. `askOfPicks` lost `asks: null`: the builder does not call it where there is no ask. The type comments of 4.4 went with the rest. Two flags of the pass were not taken as asked: `TOPUP_MAX` keeps its name, since the builder's own total uses it too and a test pins the largest total the column holds; `itemsOnLists` still drops an any item's ratio, which a test now states.
- 7.3, code review: four fixes. A total below 0 would have failed `offer_ask_money_range` and refused the offer; it now keeps nothing. The held line is tied to the post, not its list, since two posts can share a list. The price comparison rounds as the currency is shown, so 14,000.40 against 14,000 KRW matches. The spec now says that a pick that can't be sent does not count, as Decision 1 does. Left as they are: `postWantOf` states in TypeScript the row the insert picks in SQL, where a post deleted meanwhile must still fall back; its test covers the same three cases.
- 7.6: `packages/api/AGENTS.md` is the only `AGENTS.md` that changed.

## Local proof

2026-12-25, on a throwaway copy of the local database (dropped after), with two test accounts, seeded posts and a dev server of its own. The three migrations the copy was missing ran there and nowhere else, this one last. The 27,195 offers already in it hold four nulls.

**What an offer keeps.** 28 offers sent as the test buyer, each read back from the table:

| Offer | Kept |
| --- | --- |
| Swap at 2, 2 and none; the same with a forged number in the request | 5 |
| The same with a give their Want has at 3:1, or in a set rule at 2 | nothing |
| Any serial × 2, all at 2; any serial over 2, 3 and none | 4; nothing |
| No ratio; a ratio on the Want only; the same copy on a list that asks none | nothing |
| Closed post, 1 given for 3 asked | 3, sent |
| Sale at 12.00 USD paid 12, 10, 15 or 15,000 KRW, with an objekt, with objekts only, with nothing | 12.00 USD, 0 unpriced |
| 5 on sale, one QYOP and one with no price; 2 QYOP; hidden copies at 5,000 and 8,000 | 9.00 USD and 2; no amount and 2; no amount and 1 |
| List currency "WON" paid in KRW | 14,000.00 KRW |
| Sale list with no currency; only gives on a sale post; a Buy post | nothing |
| Owner's counter, a counter to it, an offer from Trade over the owner's open one | nothing |
| `wantRatiosOn` made to throw, with a give; without one | sent, nothing kept, error logged; 4 |

The change was undone after the last row, and the next send kept its number.

**Who receives it.** `offer.views` gave the owner an `ask` for every offer that kept one, and the sender no `ask` key in any of 29. On the list that hides serials, the builder's response said `ratioVaries` for the mixed collection, 2 for the ones that agree, and held none of its objekt ids. The number of database reads in each function is the same as before; `wantRatiosOn` is the one new read.

**The card.** Each of the 36 cards in the owner's thread read as Decision 6 says, or had no line. After every ratio on the have post was cleared and the sale price raised to 15.00, two offers still returned 5 and 12.00 USD. Collapsed cards, the sender's cards, the trade page, My trades and the notification had no line; the accepted card still did once expanded. 5 for 1 opened the confirmation with "You asked 10, they give 1"; 3 for 2 with 5 asked was accepted on one press, with none.

**The builder.** In English at 1440 px: the counts, each top-up wording, a give not on their Want, want counts, by hand and by rule, two rules, a set rule, a Want that only buys, ratios on both sides, mixed copies, a switch of Offer on, a sale post, a counter, a pick in a trade in progress. With the Want's read blocked, no line showed and Send worked. A real Send from the page, below the number on a closed post, went through and carried no new field. Not looked at: the chips on the rows and header of the serial dialog, whose file this change does not touch.

**Adding a give.** The line was gone for 293 ms on each give added. With `useHeldAsk` it goes from "You give 1." to "You give 2." in one step.

**After the proof.** The renames and the review fixes of 7.3 came later. They have unit tests, the full check and the build, and were not run against a database or a browser again.

**Widths and languages.** Not every scenario was repeated at 390 px, only the two lines and four of the cards. There each line sits under its tiles and above the Send bar. The longest builder line and "2 of 5 had no single price…" wrap to two lines in Korean and Japanese, with no sideways scroll at 390 or 1440 px.

## Production counts

2026-12-25, about 07:00 MYT, read-only, server load 3.7 on 2 cores. Times are the server's own (`EXPLAIN (ANALYZE, BUFFERS)`), three rounds in one session, everything already in memory.

- `offer` holds 29,761 rows: 5.4 MB, 13 MB with its indexes. 426 offers were sent in the last 24 hours. No transaction held it, and none was running long. The migration's four checks read those 5.4 MB once.
- The largest want list on Trade has 12,727 entries, all through rules. `list_rule` has 686 rows.

| Read | Rounds | Median |
| --- | --- | --- |
| `wantListOf` before, whole list | 10.7, 15.9, 20.1 ms | 15.9 ms |
| `wantListOf` now, whole list | 23.7, 26.5, 23.1 ms | 23.7 ms |
| `wantRatiosOn`, 200 collections of it | 10.5, 9.7, 6.3 ms | 9.7 ms |

Both are under the 50 ms limit of task 7.1, on the worst list there is. The added time is the join to `list_rule` over 12,727 rows; it reads 14 more pages.
