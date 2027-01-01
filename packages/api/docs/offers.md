# Offers and trades

Part of `packages/api/AGENTS.md`, which points here.

## Offer get sources

### Where a get item comes from

- A get item comes from the partner's `askableOnTrade` lists (`services/trade/lists.ts`); a bound list kept off Trade is never asked from.
- A partner's post carries its own name and its lists' texts (`postText`, `lib/post-text.ts`), only what Trade shows the same viewer. Both fields are left out when empty.
- Where an offer starts never narrows the get side, except that every ask comes from one post for a partner with lists.
- Sale prices are information: `createOffer` reads them to keep the ask, and never checks them. The top-up stays the sender's unverified amount.
- The ask is what the post wanted for the picks: a number of objekts by ratio, or a total by price. `askOfPicks` (`schemas/offer-ask.ts`) works it out for `createOffer` and for the builder's line about ratios, so change it there only. On a sale post the builder shows its own asking total (`askingTotal`, web) instead; both add up through `sumAsks`. The offer row keeps totals (`ask_count`, or `ask_amount` with `ask_currency` and `ask_unpriced`), or the post's ratio when there is no sum (`ask_ratio_give`, `ask_ratio_get`), all null on a counter; `toOfferView` sends them to the recipient alone. An ask that can't be worked out never refuses an offer.
- **A post's ratio in the ask** (`docs/trade.md`, A post's ratio): the picks that follow it count together, a started round as a full one, and own ratios and sets are added to that. A give with its own ratio on the Want takes that many picks first. Where no sum can be told, such as own numbers on both sides or an any-serial ask whose copies differ, the ratio itself is the ask. A pick's `ratio` is never the post's: it is the entry's own, or its list's while that counts (`entryRatioOf`). The post is the one the offer names (`offerRowOf`). `wantRatiosOf` likewise tells own ratios only there, 1 included.
- `askAtSend` reads the Want's ratios for any give on a post with a ratio, not only when a pick carries one: a give at its own ratio changes the sum, and without the read Send would ask for another number than the builder showed.
- The ratio is `askRatio` on the view and not a third kind of `ask`: a tab from before it formats every kind it doesn't know as money, and crashes.
- What a person put into their own offer keeps no ratio in the answer to it: a kept objekt under You get follows the post, also one from a set unless the set is asked for again, and a give they asked for (`askedGives`) takes none from their Want, though it uses up the want count. The builder and `askAtSend` share both rules.
- A copy's terms on a list come from `entryCovering` (`lib/offer-entry-ratio.ts`): the entry naming it, else the whole-collection entry. An any-serial item whose copies ask different ratios carries `ratioVaries` and no `ratio`, never the first copy's.
- An any-copy ask draws only on the chosen post's copies; `checkItems` refuses asks that need copies from two lists.
- The builder's whole read merges the partner's lists, so an item names only the first list that shows it. `perList` (`lib/offer-per-list.ts`) says what each list offers of a collection on two or more, from rows already read, and must agree with a picker read of that list. A list that hides serials puts no id in `shown`: an id there would tell the sender which copies that list holds. A copy they offered in the countered offer sits on no list, so it is not a shown copy in either read (`shownOnLists`): any serial on its hidden-serial list still covers it.
- A picker page never splits a collection. `OFFER_SIDE_LIMIT` stays at or below `CANDIDATE_PAGE_SIZE`: a counter's give flags come from one unpaged read that returns at most one page.
- A counter's any-copy asks read every copy of their collections in one `copiesOf` read, never one per ask.
- With no lists, the partner can be asked only for the objekts they offered in the countered offer, or for what a fix keeps (Fixing a cancelled offer).

### Sets

- A set is asked for whole or not at all, by the list the offer is on. `checkSets` (`lib/offer-sets.ts`) decides it right after `placeAsks` and before every slower check. It needs all entries of that list, so `checkSetsAtSend` (`services/offer/set-asks.ts`) reads them a second time, only when an asked collection is in a set there.
- An ask belongs to a set by its token, whatever `setId` it sends; an ask with no token, by its `setId`. An unknown `setId` is ignored: the set was ungrouped. An ask with no token and no set reaches loose copies only, so asking for more of them than the list holds loose, less those named by token, is part of a set too.
- An objekt the partner put up in the countered offer needs no rest of its set, and counts toward the set once another of its objekts is newly asked for. That is `keptFromOffer`. Where no list entry fits it either (`listId` is null), the offer must still be a counter, or a fix of the newest offer, inside the transaction.
- Accept, and what an owner gives, are never checked against sets: accepting agrees to the split.
- A list that hides serials never says which copies are in a set. `entriesFitting` matches no token to its entries, so a token newly asked for gets the same `not_listed` for a member, a loose copy and a copy on no list. `checkSets` ignores tokens there and refuses by collection alone. The picker's set carries no id, serial, reserved mark or open offer of any member. A new field on a member, or a refusal that names one, has to keep to this. `reprint` is the one exception (owner, 2026-12-29): the picker, Trade and the list's page mark a hidden-serial copy that is a reprint, though a seller whose profile shows a single reprint of that collection gives that copy away, since a buyer not told of a reprint is worse off. An any-copy item carries it only when every copy the ask can take is a reprint (`anyCopyItem`). Beside a set on that list, every held copy counts, the set's own and reserved ones included (`collectionOn`): a mark that came and went would tell that the set's copy is in a trade. A sent offer that names no copy has no mark: the owner still picks which one goes.
- `shareCopies` is the one place that shares out copies, for the picker and for Send, through `shareOnList`. An accepted ask for any copy reserves no token, so its open leg comes off the list's copies first, members included. A set whose needs no longer fit can't be asked for. Where serials show, neither can a set with a reserved or named member, and every free copy of a set stays out of reach of an ask for any copy. Where they are hidden only the counts decide, since anything else would tell which copy is in the set: a set that fits keeps its copies back, one that doesn't keeps none. There a loose copy can hide from the count that a set's own copy is gone, so Send also checks that each set asked for by name is still whole (`refuseBrokenSets`).
- `sets` holds only sets missing no objekt, and `items`, `salePrices` and `perList` never hold a member. "N available" beside a set is capped at the list's loose entries, since `checkSets` refuses more, and names the list that can spare most (`anyOnBestList`): an offer draws on one list. `saleAsksOf` takes the members for their list's currency alone, since a list of nothing but sets still needs one.
- Matches under You get take a loose copy first, else the open set with the lowest id that has room (`chooseSets`).
- A set enters both stored totals as one part, at its own price or number (`askOfPicks`): with no price it counts as unpriced, with no number its objekts' ratios added up stand in. The set of each ask comes from `checkSets`' `setIdByAsk`, never from the input.

### The recipient's offer rules

- Each post's Want item "Open to other offers" (`trade_post.open_to_offers`) and one post per offer are the recipient's rules; the account holds none. `createOffer` applies both before `checkMessageRate`, which spends a send slot, through the pure `lib/offer-recipient-rules.ts`.
- Rules count as their expansion: a closed post whose Want holds only a set rule takes exactly the collections it expands to.
- One post per offer refuses `other_post` unless every ask comes through one `askableOnTrade` list (`onePostVerdict`); it never trusts the client's `post`, which a sender can leave out by offering from chat.
- The builder's "Not on their Want" mark is a web read, never the server's check.
- An offer names its post by `postId`; `resolvePostRow` resolves another person's row or any other lead to null, never a refusal. The legacy slug fields `post` and `wantList` are read only when `postId` is absent. `fromList` and the picker's `wantList` stay list slugs.
- `offer.post_id` is the post the "Offer on" line reads; once the row is gone the line falls back to `offer.post_list_id`, the list that led it. No post writer moves `post_id`: a merge that deletes the row sets it NULL. The line's tags, and those of Offer on's choices, come from the row through `leadPostTags` (`lib/trade-posts.ts`), never from the lead list alone: Open to and `takes_swaps` live on the row.

- A closed post, "Not on your wants" and the message request (`wantedOn`, `fetchOffers`, `givesWanted`) judge each give by its copy's keys (`docs/lists.md`, Wants of one version). Every give names a token, so its version is known, or known to be undecided.
- An ask for any copy can't promise a version. The prefill makes one for an exact want only when every copy it can bring is of that version.

### The post's ratio at Send

An offer on a post with a ratio of its own is refused `below_ratio` while it gives fewer objekts than `askOfPicks` asks for and the sender pays no top-up. `missingUnderRatio` (`schemas/offer-ask.ts`) compares the two, for the builder and for Send. Where no sum can be told, nothing is missing.

- **Held to it:** an offer that answers nothing the partner sent in the same exchange: a first offer, and a replacement of the sender's own open offer, also after the partner has countered. A counter is free, and so is an offer sent while the partner's is open. A fix is free when the partner sent an offer in the exchange behind the cancelled one (`partnerAnswered`, `lib/offer-fix.ts`); `offer.fix` returns that as `meetsRatio`. `mustMeetRatio` there decides it at Send.
- **Nothing is missing while every pick is a kept one** (`onlyKept`). A fix also keeps what the owner sent early, and a kept pick has lost its own ratio, so the post's would ask for more than the first offer did.
- No offer stores what it fixed, so `partnerAnswered` takes an offer cancelled over an objekt right before another as the one it fixed. A plain new offer after a cancelled one looks the same, which errs to free, and only for a fix.
- The check sits in the transaction, right after `createEffect`: only under the conversation lock is it known whether the offer is new, a counter or a replacement. The partner's offer can end between the page and Send.
- The refusal carries its reason and no numbers: on a list that hides serials, they would say more about a copy than the picker does. The page reads the candidates again and works them out.

## Offer give picker

Copies of the wrong version are left out in the `where` (`fittingWhere`, `services/offer/picker/mine.ts`), never after the read, or pages come out short and the cursor skips. `ownedGroupPage` takes a condition on whole collections (`isExtra`, Only extras) as `groupsWhere` and one on copies as `where`. "From your have lists" is read after the page, so it takes the extras as ids read beside the page: counting them a second time there doubled the first page's time for the largest holder. `wantCounts` and `wantRatios` are keyed by want key: read them through `wantedKeyOf` with `givenVersion`, which is null for a copy marked `undecided`. A tag is under the slug, or under each copy's `pickerTagKey` where the collection's versions would get different tags.

With Only what they want on, You give's grid read groups the collections held by hand on the want lists it keeps to above those only a rule wants (`wantGroups`, `lib/offer-rules.ts`). Every cursor of a grouped read carries `byRule`. A cursor without it was cut ungrouped, before a deploy or before the partner added a rule, so `ownedGroupPage` keeps paging ungrouped: reading it as a by-hand cursor would send some collections twice. The web groups by the first page's `byRule` alone.

The builder's read of `theirs` also names the conversation's open offer (`openOffer`), so the page can say that sending ends it. It only informs: `createEffect` decides at Send, from whatever is open then.

## Estimated serials

An estimated serial comes from `isSerialEstimated(mintedAt, anchored)`, never from mint time alone. Load the anchored set once for the objekts a read returns, beside its other reads (`anchoredSerialIds`).

## Objekts sent before Accept

`offer_item.sent_at` is the time an objekt went from its giver to the other party. The worker writes and clears it while the offer is open, and it stays as it was once the offer ends.

- An item's window opens at its `sent_at`, else at its offer's `created_at` (`transferWindowStart`). Sending an offer (`keptWindowStarts`), Accept and the worker's upkeep follow it. The trade's transfer match opens at the earlier of the two times instead. The upkeep and the match say it in SQL, so change all four together.
- A sent objekt skips the ownership check, never the one that it is of the collection its item names (`reachedReceiver`): the client sends both, and a leg verifies by the objekt alone.
- An offer that counters or replaces the open one may keep an objekt already sent (`keptWindowStarts`). The new item is stored with the transfer's time and the old one loses it, in one transaction. A mark left on an ended offer therefore means that no later offer took the objekt over, and the web's card relies on that.
- The worker deploys before a web that writes such items: an older upkeep looks from the new offer's `created_at`, finds no transfer, and cancels the offer.

## What ended a cancelled offer

`offer_item.gone` marks the objekts an offer was cancelled over. It is written in the transaction that cancels (`services/offer/gone.ts`), and `offer.cancel_reason` says how they went. It is a record: an objekt that goes later is never marked, and one that is free again keeps its mark. An offer cancelled before the column has none, so its card gives the general reason.

- **Nobody is named on a guess.** Accept marks an item only when its giver gave the same objekt in the accepted offer (`markTraded`). The worker marks one that left the wallet only when `leftGiver` finds the transfer (`apps/worker/docs/trade-verifier.md`, Trade verifier). An unmarked cancel shows the general reason.
- **A block shows neither.** Whatever `shownCancelReason` hides takes `gone` with it, in the offer view and in `listNotifications`. A new read of either has to do the same.
- An ask for any copy has no `objekt_id`, so it never cancels an offer and is never marked.
- `offer.acceptEnds` tells the viewer beforehand, by the condition Accept cancels by (`endedByAccept`, `services/offer/cancel.ts`), narrowed to their own offers. It leaves out the other person's offers on purpose: no one learns what other members are offering.

## Fixing a cancelled offer

`offer.fix` (`services/offer/fix.ts`) reads the conversation's newest offer, cancelled over an objekt (`OVER_OBJEKT_REASONS`), as a new offer starts from it. `fixes` on `createOffer` names that offer, so the new one may keep what it held. The pure rules are in `lib/offer-fix.ts`, and both go through `cancelledOffer` and `grantsOf` (`services/offer/fix-grants.ts`), so the page and Send agree.

- **`fixes` only grants.** An id that doesn't qualify is ignored, and the answer is that of a plain new offer: a refusal of its own would say something about someone else's offer. It grants asks the partner put up in this conversation, gives they asked for or already received, and objekts sent before the cancelled offer ended. The one exception is `refuseSuperseded`: a party whose send failed for lack of a grant that a newer offer took away gets `offer_changed`.
- What can't go is judged live, never by `gone`: that is a record of what ended the offer.
- Under the conversation lock Send checks again that the named offer is still the newest. If not, a new offer that keeps or carries anything is refused.
- `offer.fix` refuses `not_accepting` for a block and for a trade block alike, and only for an offer that can be fixed. The card's button never depends on either.
- No offer stores which set an ask came from. `setsInFix` works it out from the lists of now, and on a list that hides serials it prefers loose copies.
- `answers` (`answersPartner`) says that the fix is on no post, as a counter that asks for nothing new is. A fix on a post is asked at that post's ratio of now, like any new offer.
- `receiveAt` goes to the person who chose it alone.
- `parent_id` stays null: it means "counters".

## Wrong copies

A wrong copy is accepted in one place, `acceptCopy` (`services/offer/verify.ts`), under the trade's row lock.

## Legs marked as received

A leg confirmed by hand (`confirmLeg`) has `verified_at` and `confirmed_at` but no `tx_hash`, so every "done" count takes it unchanged and a verified leg may have no hash. Only three reads tell it apart, through `confirmed_at`: reputation's verified count, `rateRefusal` and the trade read's `confirmedAt`. A pending wrong copy on the leg refuses `copy_pending`, since the worker's copy jobs skip a closed leg.

Before it closes a leg, `confirmLeg` looks for a delivery the trade doesn't show yet, since a leg closed by hand records no transfer and leaves that one free to verify another leg.

- **What it asks.** `hasUnshownDelivery` (`lib/trade-match.ts`) reads every open leg with the same giver, receiver and collection (`legsAlike`), in this trade or another, not only the pressed one: the match gives a transfer to the oldest any-copy leg, and the receiver can't tell two of them apart. A different copy counts until `trade_substitute` has it for that leg.
- **What it does.** It refuses with `delivery_arrived` and leaves the write to the verifier's next run. When the indexer may not have read everything mined before the press, it refuses with `indexer_behind`, through `stillBehindAfterWait`, which `cancelTrade` uses too.
- **Where it runs.** Before the transaction: `stillBehindAfterWait` can wait 20 seconds, too long to hold the trade's row lock. The verifier may run in that time and give the delivery to another of those legs, which the second look then no longer sees. So the check under the lock refuses when any of them has a `tx_hash` by then.

## Money trades that end badly

A money trade is one whose offer has a top-up. The site never learns whether it was paid, so no rule may read as if it did.

- **Fault.** `failedTrade` (`lib/offer-rules.ts`) says who is at fault in a failed trade and who may rate. A payee who alone still owed a transfer is not at fault, and both parties rate. In every other case the side that alone still owed is at fault, and only the other one rates.
- **In SQL.** `faultSql` (`services/trade-fault.ts`), for reputation and Repeat breakers, builds its `CASE` by running `failedTrade` over every case of who owes and who pays, so the rule is changed in `failedTrade` alone. Its two `owes` reads must mean what `failedTrade` means by owing: a leg from that party with no `verified_at`.
- **Who is paid.** `payeeOf` reads `offer.topup_payer` against the offer's sender and recipient. For a trade they are `user_a` and `user_b`, as accept writes them.
- **Report.** `canReport` allows a cancelled trade only with a top-up, for `CANCELLED_TOPUP_REPORT_DAYS` after it ended, whatever ended it. The trade read and `fileReport` both ask it, so the page never offers a report the server refuses. The web takes `canReport` and `partnerAtFault` from the read and never works them out from the legs.

## Received objekts

Every place that sets a leg's `verified_at` calls `removeReceived` (`services/list/received.ts`) for those legs in the same transaction: the worker's verifier, `acceptCopy` and `confirmLeg`. It takes leg ids, never the trade. On each want list with the switch on, each leg lowers the want count (`docs/lists.md`, Want count) by one: it takes the oldest hand-added entry of its collection that is older than the leg's `verified_at`, so a list switched on later or an entry added back is not reached. An entry of the copy's exact version goes first, then one of Any, and one of the other version never (`receivedRows`, `lib/want-count.ts`); the version is that of the copy that arrived, read from the indexer only when a list wants the collection by version. It locks the lists, in id order, before it reads their rows, or two trades delivering one collection at once would take the same row. It stays out of `finishSettle`, which an expiry that accepts a copy never calls.

The trade page offers the same to a list with the switch off. Remove deletes the collection's hand-added entries of the version the line names. Remove what I get in trades (`dropReceived` with `always` and `tradeId`) turns the switch on and lowers each count by what that trade delivered. Nothing records that a leg has lowered a count, so two things keep it to once: only the request that turns the switch on lowers anything, and it locks the trade row first (`lockTradeRow`), as every verification does, so a leg verified at that moment is counted here or by `removeReceived`, never by both or neither.

## Receiving profile

`offer.receive_address`, `trade.receive_a` and `trade.receive_b` hold a party's chosen receiving profile, and null means no choice. The choice narrows Send to and never verification. `addressSet` (`lib/trade-match.ts`) still takes any of the receiver's linked profiles, so keep the columns out of it. A party chooses only among the `to_addresses` of the legs to them (`receiveOptions` in `lib/offer-receive-at.ts`), and the unlink guard already keeps those linked. A stored choice outside them reads as no choice. `setReceiveAt` pings `publishTouched` and writes no notification row.

`offer.openLegs` answers, for one of the caller's linked addresses, what open legs of trades in progress take from it (`giving`) and may bring to it (`coming`); it is the caller's own and stays out of `/api/v1`. With several linked profiles, an any-copy leg given counts on every profile in its `from_addresses`, and a leg coming shows on every profile in its `to_addresses` until the caller chooses one, then on that one only. A named leg given is answered by token id whatever the address, since only the profile holding it can match it. A copy coming has a null version when it is any copy or too new for a missing mark to mean Original.

## Cancel by agreement

Each cancel-request procedure locks the trade row `FOR UPDATE` before reading or writing a request, the order the verifier and `cancelTrade` take. Nothing closes a pending request when the trade ends another way, so every read gates on the trade being `in_progress`.

## A party who can't trade

A ban or trade block changes no accepted trade, only who is told to send. `firstSender` puts the sanctioned party first, so both pages, the chat deal and the reminder read one answer; overriding one viewer's page would leave each side waiting for the other. `readTradeSanctions` is read live, never through the reputation cache. `TradeView.partnerHold` picks the words, and stays set for as long as the trade runs: after the partner has sent, the payment line still needs it. A leg's `hold` keeps the viewer's own objekts out of Needs you while a banned partner still owes. Neither "Don't send" nor `hold` may outlast the partner's own part: once that has verified, not sending puts the viewer at fault.
