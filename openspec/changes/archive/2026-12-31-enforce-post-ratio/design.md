# Design

`api/` is `packages/api/src/`; `offers/` and `composer/` are `apps/web/src/features/offers/` and `apps/web/src/features/trade/composer/`. Names are as of `94b91386f`.

## Context

- `askOfPicks` (`api/schemas/offer-ask.ts`) already works out what a post asks for the picks. The builder runs it for the line under You get (`offers/builder/form.tsx`), and `askAtSend` (`api/services/offer/ask.ts`) runs it at Send to keep the number on the offer. Nothing compares the number with what is given.
- Under a post's ratio, `askUnderRatio` gives up in two cases that now need a number: picks that are not a multiple of the ratio's first number, and any give with its own ratio on the Want.
- `rowRatio` is null for a stored 1 and 1, for a Sell or Buy post, and for a post that never said its ratio. Only a have list has `asks.kind === "have"`, so a Swap post with only Wants never gets this far.
- `createOffer` knows only inside its transaction whether an offer is new, a counter or a replacement (`createEffect`, from the open offer it has locked). `offer.parent_id` is set for a counter alone; a replacement and a fix store none.

## Goals / Non-Goals

**Goals:** one sum for the line on the page, Send and the server; never refuse where the sum is unclear; no migration.

**Non-Goals:** see the proposal. Also not here: a general setting for how strict a post is, and any change to how a counter is asked or shown.

## Settled by the owner, and chosen here

| Settled by the owner (2026-12-31) | Chosen here |
| --- | --- |
| A new offer gives at least what the ratio asks; a started round is full | The sum is `askOfPicks`, extended (Decision 1) |
| Own numbers win on both sides; on both sides of one offer nothing blocks | How a give with its own number and the post's ratio add up (Decision 2) |
| A set counts by its number, else one for each objekt | A set beside a give with its own number is "own numbers on both sides" (Decision 2) |
| Any top-up the sender pays is enough | Checked on the amount the server has already validated (Decision 3) |
| The owner is never held, and nobody is once the owner has countered | "The other person has sent an offer in this exchange" (Decision 4) |
| Replacing one's own open offer is a new offer, also after the owner has countered | Known from `effect === "replace"` (Decision 4) |
| When the ratio changed, the picks stay and the page shows the new one | The refusal holds its reason alone; the page reads again (Decision 5) |
| A line in the builder and one in the composer | Their words and places (Decisions 6 and 7) |

## Decisions

### 1. One function, one comparison

`askOfPicks` stays the only sum. Under a post's ratio it returns `{ kind: "count", asked, given }` wherever a sum can be told, and `{ kind: "ratio" }` where none can. A second small pure function in the same file, `missingUnderRatio(ask, ratio, { get, topup })`, answers how many objekts are missing:

- 0 when `ratio` is null, when `ask` is not a count, when every pick is one a fix keeps (Decision 4), or when the sender pays a top-up above 0;
- else `max(0, asked - given)`.

The builder's line, Send and the server all read these two. So "unclear" needs no list of its own: no sum means nothing missing. A post with no ratio also yields a count, for its own numbers, and the null `ratio` keeps that one a hint.

A set with no number and no ratio on its objekts, picked alone, gives no line today. Under a post's ratio it now gives a count, one for each objekt, or Send would be off with no number to explain it.

*Instead:* a separate check on the server would drift from the line on the page.

### 2. The sum under any G for T

G is what the owner gives, T what they get. `asked` is the sum of:

- **Picks that follow the post, F of them:** `ceil(F / G) × T`.
- **Picks with their own ratio R:** R each.
- **Sets:** the set's number, else its objekts' own ratios added up, 1 for each with none.

**A give with its own number N** (the Want has it at "N of mine for this") takes N of the F picks. The other gives meet the post's ratio for what is left, so with gives N1, N2, …:

`asked = (gives used) + ceil(max(0, F - N1 - N2 - …) / G) × T`

- Gives are used largest first, and only while picks are left.
- **An own number never makes an offer worse than an ordinary give would,** where it is at least the post's rate (`N × T ≥ G`). On 4 for 4, with one give marked 1, four for four would otherwise ask for 5: the give takes 1 pick, and the 3 left are a started round. So such a give may count as an ordinary one, and `asked` is the smallest result over using the 0, 1, 2, … largest of them.
- **One below the post's rate always counts by its number.** On 2 for 1, a give marked 1 takes 1 pick, not 2: the owner said it is worth less.
- `asked` counts the gives it uses, so `given` stays the number of objekts under You give, and `asked - given` is what is missing.
- Copies past the want count, and gives the partner asked for, are ordinary ones, as `giveRatios` has them today.

This was compared with a brute-force search over every way to count the gives, on 300,000 random cases, with no difference.

**No sum, so nothing is refused:** a give with its own number beside a set or a pick with its own ratio; an any-serial pick whose copies differ (`ratioVaries`); rules on the Want that differ (`"mixed"`); a Want that can't be read (`"unknown"`); nothing under You get.

A set goes with own numbers even when it has none, since it never follows the post, and nothing says whether "5 of mine for this" was meant to cover it.

**Worked cases.** The unit tests take these rows as they are. "Own" is a give's own number; the other gives are ordinary.

| # | Post | You get | You give | Asked | Given | Missing |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 8 for 8 | 1 | 1 | 8 | 1 | 7 |
| 2 | 8 for 8 | 9 | 9 | 16 | 9 | 7 |
| 3 | 2 for 1 | 3 | 2 | 2 | 2 | 0 |
| 4 | 2 for 1 | 3 | 1 | 2 | 1 | 1 |
| 5 | 1 for 2 | 3 | 4 | 6 | 4 | 2 |
| 6 | 1 for 2 | 2, and one at own 10 | 14 | 14 | 14 | 0 |
| 7 | 1 for 2 | 2, and one at own 10 | 13 | 14 | 13 | 1 |
| 8 | 3 for 1 | 3, and a set of 4 that wants 6 | 6 | 7 | 6 | 1 |
| 9 | 3 for 1 | a set of 4 with no number | 2 | 4 | 2 | 2 |
| 10 | 2 for 1 | 5 | own 5 | 1 | 1 | 0 |
| 11 | 2 for 1 | 7 | own 5 | 2 | 1 | 1 |
| 12 | 2 for 1 | 4 | own 3, and 1 | 2 | 2 | 0 |
| 13 | 2 for 1 | 2 | own 1 | 2 | 1 | 1 |
| 14 | 4 for 4 | 4 | own 1, and 3 | 4 | 4 | 0 |
| 15 | 1 for 2 | 3 | own 3 | 1 | 1 | 0 |
| 16 | 4 for 1 | 1 | own 1 and own 1 | 1 | 2 | 0 |
| 17 | 2 for 1 | 4 | two copies of an objekt wanted once at own 3 | 2 | 2 | 0 |
| 18 | 2 for 1 | 2, and one at own 2 | own 3 | no sum | 1 | 0 |
| 19 | 3 for 1 | a set of 4 with no number | own 3 | no sum | 1 | 0 |
| 20 | 2 for 1 | any serial, copies differ | 1 | no sum | 1 | 0 |
| 21 | 2 for 1 | 2 | one that rules want at 2 and at 3 | no sum | 1 | 0 |
| 22 | 2 for 1 | 2 | 1, Want not read | no sum | 1 | 0 |
| 23 | 1 for 2 | 3 | 1, and the sender pays 0.01 | 6 | 1 | 0 |
| 24 | 1 for 2 | 3 | 1, and the owner pays 10.00 | 6 | 1 | 5 |
| 25 | none | one at own 10 | 1 | 10 | 1 | 0 |
| 26 | 2 for 1 | 5 | own 2 and own 5 | 1 | 2 | 0 |
| 27 | 2 for 2 | 4 | own 2 and own 1 | 3 | 2 | 1 |

### 3. The top-up

Only one that the sender pays counts, above 0, in any currency. On the server it is `shape.topup` with payer `from`: `topupAmount` has already refused 0, a negative and a fraction of a cent. On the page it is the test `builderAskText` makes today: on, an amount above 0, payer `from`. An opened top-up with no amount keeps its own error and hint, and pressing Send still puts focus on the amount.

### 4. Who is held to it

An offer is held to the ratio **unless it answers something the other person sent in the same exchange.** That one rule covers the owner's three cases: an owner answers the first offer, and once the owner has countered, the sender answers that.

| Offer | Known from | Held |
| --- | --- | --- |
| First offer | no open offer | Yes |
| Replaces the sender's own open offer | `effect === "replace"` | Yes |
| Counter, or Make offer sent while the partner's offer is open | `effect === "counter"` | No |
| Fix | the exchange behind the cancelled offer, below | Only when the other person sent nothing in it, and it asks for something it does not keep |

- **The server decides under the conversation lock.** `askAtSend` returns the columns and the number missing. In the transaction, right after `createEffect` and before anything is written, `createOffer` refuses `below_ratio` when something is missing, the effect is not `counter`, and the fix is not free. Its `catch` already gives the message slot back. So a Make offer sent just after the partner withdrew theirs is judged as the new offer it has become. A counter names its target, so there it is still refused as `not_open`, before the ratio is looked at.
- **A counter needs no check of who owns the post.** A counter answers an open offer of the other person, so in an exchange that began on the owner's post it is either the owner's own or comes after one. When the owner began the exchange themselves, their offer set their terms, as the builder already assumes when it shows no ratio line in a counter.
- **A replacement is held, also after the owner has countered.** Settled by the owner on 2026-12-31: replacing one's own open offer is a new offer. The sender can still wait for the next counter.
- **A fix** calls `partnerAnswered(offers, me)`, a new pure function in `api/lib/offer-fix.ts`, on the conversation's newest 20 offers from the cancelled one back. It walks back: an offer the partner sent, or one with a `parent_id`, means free; else, when the offer just before was cancelled over an objekt (`OVER_OBJEKT_REASONS`), this one may be its fix, so it goes on from there; else held.
  - Nothing stores that an offer was a fix, so a plain new offer after a cancelled one looks the same here. That errs to free, and only for a fix.
  - `cancelledOffer` (`fix-grants.ts`) makes this one more read, so the page (`offer.fix`) and Send agree. `offer.fix` returns it as `meetsRatio: boolean`.
- **A fix that asks only for what it keeps is never short.** A fix also keeps an objekt the owner sent before Accept, and a kept pick drops its own ratio. On a 1 for 5 post with X at its own 1, a fix of 1 for X would else ask for 5, while the server checks nothing once X has left the list. `missingUnderRatio` reads it from the picks, so the page and Send agree. A set asked for again is not kept.
- **A fix sent twice.** The retry finds its own first send as the newest offer, loses `fixes` and becomes a replacement, which is held. When the fix was free, or asks only for what it keeps, `neededGrant` turns `below_ratio` into `offer_changed`, as it does for other lost grants.
- **On the page:** held unless `request.counter` is set, `openOffer` is the partner's, or the fix has `meetsRatio` false or none.

No migration: every fact above is stored today, and `below_ratio` is a refusal reason, not a column.

*Instead:* checking before the transaction as well would refuse a little sooner and could disagree with the effect.

### 5. Refused because something changed

- `below_ratio` joins `OFFER_REFUSALS`, as `BAD_REQUEST`. It carries its reason and nothing else.
- **Why no numbers.** The page can work them out from what it may already see. On a list that hides serials, the picker says for a collection that all copies ask the same, or that they differ; when they differ there is no sum and no refusal. So neither a refusal nor a series of tries tells more than the picker does.
- On `below_ratio`, `useSendOffer` invalidates every `offer.candidates` read, both sides: `theirs` holds the post's ratio, own ratios and sets, and `mine` holds the Want's ratios (30 s stale time). Picks, top-up and note are state of the form and stay. No pick is outlined, since none is at fault. The message waits for that read, so the new lines do not push it out of sight, and goes once the picks or the top-up change.
- The message is true whatever changed: the ratio, an own ratio, a set's number, or a counter that ended.
- While the Want's ratios load after a change under You give, the number missing is held with the lines (`useHeldAsk`), so Send does not blink. When they fail to load there is no sum, and the server decides.

### 6. The builder's line

The line under You get stays the neutral one. What is missing goes beside Send, in the place and style of "No price named": it is on screen on a phone, and `aria-describedby` reads it on Send. The two never show together, since that one needs an empty You get.

Send is off through `aria-disabled`, as it is for a missing amount, and not `disabled`. A disabled button takes no focus, so a keyboard or screen reader user would never hear why. `sendGate` (`builder/draft.ts`) takes the number missing; every reason it already has comes first.

| | Words |
| --- | --- |
| en | They ask for {asked} of yours. Add {missing} more, or pay a top-up. |
| ko | 상대의 조건은 내 것 {asked}개입니다. {missing}개를 더 추가하거나 추가 금액을 내 주세요. |
| ja | 相手の条件は、あなたの{asked}点です。あと{missing}点を追加するか、上乗せを支払ってください。 |

It leaves out what is given: the line under You get says it. "Pay" is there because a top-up the other person pays does not count. No plural form is needed in any of the three.

The refusal:

| | Words |
| --- | --- |
| en | This post asks for more than you give. Add objekts or pay a top-up, then send again. |
| ko | 이 게시물의 조건에 모자랍니다. 오브젝트를 추가하거나 추가 금액을 낸 뒤 다시 보내 주세요. |
| ja | この投稿の条件に足りません。Objektを追加するか上乗せを支払ってから、もう一度送ってください。 |

### 7. The composer's line

In `RatioLine` (`composer/ratio-line-item.tsx`), under the two fields, in muted small text, tied to both fields with `describedBy`, which `NumberSentence` already takes. It reads `ratioToSend(line)`, so an empty field is 1.

| | Words |
| --- | --- |
| en | Offers must give at least {get} for any {give} of yours, or pay a top-up. |
| ko | 제안하는 사람은 내 것 {give}개당 {get}개 이상을 주거나 추가 금액을 내야 합니다. |
| ja | オファーする人は、あなたの{give}点につき{get}点以上を渡すか、上乗せを支払う必要があります。 |

It does not show at 1 and 1, on an old post that keeps both sides, or on a Swap post that has Wants and no Has. There the ratio is still shown on Trade, but no offer is held to it, and the line would be untrue.

The Korean and Japanese strings are drafts; no native reader has checked them.

### 8. What an offer keeps

Nothing new is stored. `ask_count` now also holds the sum for uneven picks and beside a give with its own ratio, so the recipient's card reads "these for 2 of theirs. They give 2." where it read "any 3 for 1 of theirs." `ask_ratio_give` and `ask_ratio_get` stay for offers with no sum and for those already sent. `asked` is at least 1 whenever something is picked, so `offer_ask_count_positive` holds.

## Risks / Trade-offs

- [Offers that owners would have accepted are lost: 5 of the 19 counted before] → Settled by the owner. An owner who is flexible leaves the ratio out, and the composer's line says what it does.
- [A post whose ratio was typed the wrong way round now refuses good offers] → The composer's line puts the numbers in a sentence.
- [An owner whose old ratio was copied onto the post is not told] → Settled by the owner. Edit post shows the line.
- [A cheap way round: 0.01 as a top-up] → Settled by the owner; a minimum can come later.
- [One pick and one give with own numbers let any offer through] → Settled by the owner: unclear never blocks.
- [A high ratio can ask for more than the 200 objekts a side takes, such as 1 for 99 with 3 picks] → A top-up or fewer picks still work, and the line says the number.
- [`picker-own-filters` edits the same builder files] → No shared requirement. Whichever merges second rebases.

## Migration Plan

**Deploy:** the web alone. It serves the API and the page from one build, there is no migration, and the worker creates no offers. Order does not matter.

- **While both builds run:** a new page answered by the old server gets no `meetsRatio`. It takes a missing value as free, leaves Send on, and the old server accepts.
- **A tab from before the deploy** shows the old lines with Send on. The new server refuses a short offer with a reason the tab doesn't know, so it reads "Couldn't send the offer. Try again." The picks stay, and a reload shows why. No older reason fits better: each names a wrong cause, and most outline picks. It should be rare: 19 first offers were below a ratio in the 7 days counted, across all tabs, though 65 more posts have had one since 2026-12-31.
- **Rollback:** the build before. Offers sent meanwhile read as they are.

**Right before the deploy (release note, not a gate and not a task).** Count how first offers below a post's ratio ended, read-only, since the block ends most of them. The owner runs it, or allows it for that run. Before: 19 from 2026-12-24 to 2026-12-30, none with a top-up: 5 accepted, 5 declined, 3 ended another way, 6 open.

```sql
WITH first_offers AS (
  SELECT o.id, o.status, o.ask_count, o.ask_ratio_give AS g, o.ask_ratio_get AS t,
    count(*) FILTER (WHERE i.side = 'give') AS given,
    count(*) FILTER (WHERE i.side = 'get') AS picked
  FROM offer o
  JOIN offer_item i ON i.offer_id = o.id
  JOIN trade_post p ON p.id = o.post_id
  WHERE o.parent_id IS NULL
    AND p.ratio_give IS NOT NULL AND NOT (p.ratio_give = 1 AND p.ratio_get = 1)
    AND NOT (o.topup_amount IS NOT NULL AND o.topup_payer = 'from')
  GROUP BY o.id
)
SELECT ask_count IS NULL AS uneven, status, count(*)
FROM first_offers
WHERE given < coalesce(ask_count, ceil(picked::numeric / g) * t)
GROUP BY 1, 2 ORDER BY 1, 2
```

The `uneven` rows are a rough count: they keep only the ratio, so own numbers in them are not seen. A post that got its ratio after the offer was sent is counted too. The query runs on the local copy; it has not been run on production.

**After the deploy**
- Sentry: no new error from `offer.create`.
- With the owner's yes for the test offer: one short offer on a post with a ratio is refused, and the same offer with enough is sent.
- Later: how many offers carry a top-up under 1 USD on such posts.
