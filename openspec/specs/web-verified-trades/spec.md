# web-verified-trades Specification

## Purpose
Accepted trades verified from on-chain transfers by the worker: each leg ticks off from indexer data, broken trades cancel or fail, stalled trades can be reported, and only verified trades earn feedback and the reputation line shown beside an account's name.

## Requirements

### Requirement: Legs verify from on-chain transfers
Each leg of an in-progress trade SHALL verify on its own, with nobody confirming it by hand, once the indexer records the matching transfer (the receiver can also close a waiting leg by hand, see Receiver confirms a leg):
- **Specific objekt**: that objekt moves from an address of the giver to an address of the receiver, after the offer was sent, or no earlier than the time it was already marked as sent when that offer kept it from the one before (see `web-trade-offers` Keeping an objekt that was already sent); or, after the accept, it moves to an address of the receiver from any address, so an objekt routed through another wallet (such as the giver's other account) still delivers.
- **Any copy**: an objekt of that collection moves the same way, no earlier than 10 minutes before the accept (the party accepting may have sent it just before pressing Accept).

An address counts for a party if it was linked to them when the trade was accepted, or is linked to them now. A move between two of the giver's own addresses SHALL not count, and SHALL not break the leg.

One transfer SHALL verify at most one leg. A transfer is identified by its transaction hash and token, so this SHALL hold even after the indexer is rebuilt from the chain. When more than one waiting leg could take the same transfer:
- a leg naming that specific objekt SHALL take it before any-copy legs;
- among the rest, the leg of the trade accepted first SHALL take it.

One copy sent back and forth SHALL count as one delivery. When the giver sends an objekt to the receiver, the receiver passes it back, and the giver sends it again, the later send SHALL not verify a leg if an earlier send of it, since that leg's window opened, verified a leg. The receiver can still mark such a leg received (see Receiver confirms a leg).

A verified leg SHALL record the transaction hash and time. When the last leg verifies, the trade SHALL become Completed.

A leg SHALL verify within 3 minutes of the indexer recording its transfer, even if a live update was missed.

#### Scenario: Both legs verify
- **WHEN** the user sends HyeRin 301Z #1203 to binary.bin, and binary.bin sends a copy of Nien 205Z back
- **THEN** both legs show Verified with their transaction hashes, and T-1042 shows Completed

#### Scenario: Own wallets first
- **WHEN** the giver moves the objekt from one of their linked addresses to another, then to the receiver
- **THEN** the leg verifies on the second transfer and is never marked broken

#### Scenario: Through another account's wallet
- **WHEN** after the accept the giver moves HyeRin 301Z #1203 to a wallet linked to their other account, and that wallet sends #1203 to the receiver
- **THEN** the leg verifies with the second transfer and is never marked broken

#### Scenario: Worker restarted
- **WHEN** the transfer happens while the worker is restarting
- **THEN** the leg still verifies within 3 minutes of the worker coming back

#### Scenario: Sent with the offer
- **WHEN** the giver sends HyeRin 301Z #1203 right after sending the offer, and the receiver accepts an hour later
- **THEN** the leg verifies with that transfer

#### Scenario: A copy sent before the accept
- **WHEN** binary.bin sends the user a copy of Nien 205Z for another deal, and the user accepts an offer asking binary.bin for any copy of Nien 205Z the next day
- **THEN** that earlier transfer doesn't verify the any-copy leg

#### Scenario: Two trades between the same pair
- **WHEN** T-1040 and T-1042 each ask binary.bin for any copy of Nien 205Z, T-1040 was accepted first, and binary.bin sends one copy
- **THEN** T-1040's leg verifies, and T-1042's stays Waiting

#### Scenario: Indexer rebuilt
- **WHEN** the indexer is rebuilt from the chain while a trade with a verified any-copy leg has another trade's any-copy leg waiting for the same collection
- **THEN** the transfer that already verified the first leg doesn't verify the second

#### Scenario: One copy sent back and forth
- **WHEN** T-1040 and T-1042 each ask binary.bin for any copy of Nien 205Z, binary.bin sends #88 and T-1040's leg verifies, the user sends #88 back, and binary.bin sends #88 again
- **THEN** T-1042's leg stays Waiting, whether the second send is read in the same check as the first or days later

#### Scenario: Sent again for a later trade
- **WHEN** binary.bin's #88 verified T-1040's leg, the user sent it back, and binary.bin sends #88 again for T-1050, which the user accepted the next day
- **THEN** T-1050's any-copy leg verifies with the new send

#### Scenario: Sent before a counter
- **WHEN** the giver sends SeoAh 203Z #722 during the first offer, the receiver counters and keeps #722, and the giver accepts the counter
- **THEN** the leg for #722 verifies with that transfer

### Requirement: Broken trades
If a reserved objekt in an in-progress trade moves to anyone other than the receiver, and it is still away from both the giver and the receiver 72 hours after it left, as read by the indexer (see Indexer delay), its leg breaks. A leg holding a pending wrong copy sent before the objekt left accepts that copy instead (see Wrong copy sent). When a leg breaks:
- with no leg verified yet and no received wrong copy held (see Wrong copy sent), the trade SHALL be Cancelled with the reason "an objekt left the wallet";
- with a leg already verified, or a received wrong copy held, the trade SHALL be marked Failed.

Either way both parties SHALL be notified, and every reservation of the trade SHALL be released. The break SHALL count from when the objekt left.

If the objekt comes back to an address of the giver, or is delivered to the receiver (see Legs verify from on-chain transfers), within the 72 hours, the leg SHALL not break. A return or delivery after the 72 hours SHALL not undo the break, even when the indexer reads both in one check. A move away before the accept follows the same rule, and a move away and back before the accept SHALL not break the trade.

#### Scenario: Sold elsewhere before sending
- **WHEN** the giver sends a reserved objekt to a third account, no leg was verified, and the objekt is still there 72 hours later
- **THEN** the trade shows Cancelled with the reason, and both parties are notified

#### Scenario: Sold just before the accept
- **WHEN** the giver sold a reserved objekt to a third account minutes before the accept, the accept still saw it in their wallet, and it never comes back
- **THEN** 72 hours after the sale, once it is indexed, the trade shows Cancelled with the reason, and both parties are notified

#### Scenario: Received but never returned
- **WHEN** one leg verified, then the other side sends its reserved objekt to someone else, and it stays there for 72 hours
- **THEN** the trade shows Failed, and Report a problem is offered at once

#### Scenario: Moved away and back
- **WHEN** one leg verified, the giver moves the objekt they owe to another wallet, gets it back 2 minutes later and sends it to the receiver
- **THEN** the trade never shows Failed, and Completes when that leg verifies

#### Scenario: Back after a day and a half
- **WHEN** the objekt left the giver 36 hours ago and comes back now
- **THEN** the leg is waiting again, the warning is gone, and the trade carries on

#### Scenario: Back after four days
- **WHEN** the objekt left the giver 96 hours ago and comes back now
- **THEN** the trade already ended at the 72-hour mark, and its return changes nothing

#### Scenario: Sold elsewhere after a wrong copy
- **WHEN** the giver sent a wrong copy that the receiver declined, then sends the asked-for objekt to a third account, and it stays there for 72 hours
- **THEN** the trade shows Failed, and Report a problem is offered at once

#### Scenario: Wrong copy and sale seen together
- **WHEN** the giver sends a wrong copy of #1203, then sells #1203 to a third account, the verifier reads both in one check, and #1203 stays away for 72 hours
- **THEN** the copy is accepted automatically at the 72-hour mark, as if it had been read first, and the trade carries on

#### Scenario: Copy of the sold objekt sent after the sale
- **WHEN** the giver sells #1203 to a third account, then sends another copy of its collection, and #1203 stays away for 72 hours
- **THEN** that copy is not held for #1203's leg, and with nothing else sent the trade shows Cancelled

#### Scenario: Wrong copy on another leg after the sale
- **WHEN** the giver sells the objekt of one leg, then sends a wrong copy for another leg they owe, and the sold objekt stays away for 72 hours
- **THEN** the trade shows Failed: the receiver holds that copy, and Report a problem covers it

#### Scenario: Sold while a wrong copy is pending
- **WHEN** the trade asks for HyeRin 301Z #537, a wrong copy #542 is pending, the giver then sells #537 to a third account, and #537 stays away for 72 hours
- **THEN** #542 is accepted automatically, the leg shows Verified "#542 in place of #537", and the trade carries on

#### Scenario: Indexer behind at the deadline
- **WHEN** the 72 hours pass while the indexer is 2 hours behind, and the objekt came back 1 hour before the deadline
- **THEN** once the indexer catches up the leg is still waiting, and the trade carries on

#### Scenario: Already away when this shipped
- **WHEN** a reserved objekt left the giver 30 hours before the 72-hour grace shipped, and is still away
- **THEN** its leg is still waiting, and it breaks 72 hours after the objekt left unless it is back, delivered or confirmed first

### Requirement: Wrong copy sent
While a specific-objekt leg of an in-progress trade is waiting, the system SHALL record a **wrong copy** for it when the indexer records a transfer that:
- moves an objekt of the leg's collection, other than the leg's own objekt;
- goes from an address of the giver to an address of the receiver (as "Legs verify from on-chain transfers" counts addresses);
- happened no earlier than 10 minutes before the accept;
- has not verified any leg.
- is the first such send of that objekt: one passed back and sent again is the same copy, recorded once.

A wrong copy SHALL be recorded within 3 minutes of the indexer recording its transfer. One transfer MAY be recorded against several waiting legs, but it SHALL verify at most one.

On the trade page, the leg's card SHALL name the serial sent beside the asked-for serial, with the wrong copy's transaction hash and how long ago it arrived. The next-step banner SHALL carry the decision (see Next-step states):
- **The receiver** SHALL see Accept #542 and Decline. Accept SHALL ask for confirmation first, and SHALL then verify the leg with the wrong copy's transfer exactly as if the leg had asked for it, recording its hash and time. Decline SHALL close the wrong copy, and the leg SHALL keep waiting for its own objekt.
- **The giver** SHALL see that the receiver can accept it. Otherwise they still need to send the asked-for objekt. Once it's declined, the leg's card SHALL show that it was declined.

Only the receiver SHALL be able to accept or decline, and only while the trade is in progress and the leg is waiting. A refused request SHALL leave the trade unchanged. A leg verified through an accepted wrong copy SHALL show the serial that was received, with the asked-for serial beside it.

A pending wrong copy SHALL count as accepted, with nobody pressing Accept, at the first of:
- **its deadline**, 72 hours after it was recorded;
- **the trade's expiry**, `TRADE_EXPIRE_DAYS` after accept;
- **its leg breaking**: the asked-for objekt leaving the giver (see Broken trades);
- **another leg breaking**: a break on any other leg of the trade ending it (see Broken trades). Each open leg holding a pending copy then accepts it before the trade's outcome, and who is at fault, is decided.

Each of these SHALL wait until the indexer has read the chain past it (see Indexer delay), so an asked-for objekt sent in time verifies the leg first. Accepting it SHALL verify the leg exactly as Accept does, and mark the leg as accepted automatically. Of several pending copies on one leg, the earliest sent SHALL be accepted. A copy whose transfer has verified another leg SHALL no longer be offered or accepted. Moving the copy on from the receiver's wallet SHALL not stop it.

The receiver SHALL see when the copy counts as accepted ("Counts as accepted on Oct 18 unless you decline"), and the giver that it will be. Decline SHALL stay possible until then, and a declined copy SHALL never be accepted.

A trade with a received wrong copy that is still waiting on the receiver, or was declined, SHALL be treated as one where a transfer was made:
- Cancel trade SHALL show disabled with the locked note, as after a verified transfer.
- With a declined copy, if it is still in progress `TRADE_EXPIRE_DAYS` after accept, it SHALL end Failed, not Cancelled, so Report a problem is offered.
- With a declined copy, if a leg breaks (see Broken trades), it SHALL end Failed, not Cancelled.

A wrong copy SHALL stop being offered once its leg closes: the asked-for objekt verified, another wrong copy was accepted, or the trade ended.

A copy that was already pending when this rule shipped SHALL have its 72 hours counted from then.

#### Scenario: Our serial was off
- **WHEN** the trade asks for HyeRin 301Z #1203, and the giver sends the copy Cosmo shows as #1203, which our index has as #1207
- **THEN** within 3 minutes both parties see "sent #1207, this trade asks for #1203" in the banner, the leg's card shows "Sent #1207 instead" with its hash, and the leg stays Waiting

#### Scenario: One wrong copy sent twice
- **WHEN** T-1040 asks binary.bin for Nien 205Z #101 and T-1042 for #102, binary.bin sends #88, the user sends it back, and binary.bin sends #88 again
- **THEN** each leg records #88 once, from the first send, so the two legs can't each accept a send of it

#### Scenario: Receiver accepts
- **WHEN** the receiver accepts the wrong copy and confirms
- **THEN** the leg shows Verified with that transfer's hash and "#1207 in place of #1203", progress counts it, and the trade completes if it was the last leg

#### Scenario: Receiver declines
- **WHEN** the receiver declines the wrong copy
- **THEN** the leg stays Waiting, the giver's card shows the copy as Declined, and Cancel trade stays locked for both parties

#### Scenario: Right copy arrives after a wrong one
- **WHEN** a wrong copy is waiting on the receiver, and the giver then sends the asked-for objekt
- **THEN** the leg verifies with that transfer, and the wrong copy is no longer offered

#### Scenario: Someone else tries to accept
- **WHEN** the giver, or an account outside the trade, asks to accept the wrong copy
- **THEN** it is refused, and the trade is unchanged

#### Scenario: Expires holding a wrong copy
- **WHEN** a trade with a declined wrong copy and no verified leg reaches its expiry
- **THEN** it ends Failed, both parties are notified, and Report a problem is offered

#### Scenario: No answer
- **WHEN** a wrong copy #1207 has waited on the receiver for 72 hours, and the indexer has read past that time
- **THEN** within 3 minutes the leg shows Verified "#1207 in place of #1203", marked accepted automatically, and the trade completes if it was the last leg

#### Scenario: Deadline while the indexer is behind
- **WHEN** a wrong copy's 72 hours pass while the indexer is 2 hours behind, and the giver sent the asked-for objekt an hour before the deadline
- **THEN** once the indexer catches up the leg verifies with the asked-for objekt, and the wrong copy is no longer offered

#### Scenario: Expiry first
- **WHEN** a wrong copy is recorded on day 13, and the trade reaches its 14-day expiry with that copy still pending
- **THEN** the copy is accepted then, and the trade ends as its legs decide instead of Failed for the copy

#### Scenario: Another leg breaks
- **WHEN** A owes #1203 and sent wrong copy #1207, still pending, and B's leg then breaks because B sold the objekt B owes
- **THEN** #1207 is accepted automatically, A's leg shows Verified "#1207 in place of #1203", the trade ends Failed with B at fault, and A can leave feedback

#### Scenario: Another leg breaks with a declined copy
- **WHEN** A's wrong copy #1207 was declined, and B's leg then breaks
- **THEN** #1207 stays declined, A's leg stays unverified, and the trade ends Failed

#### Scenario: Several copies
- **WHEN** a leg holds pending copies #1207 and #1209, sent in that order, and the deadline passes
- **THEN** #1207 is accepted, and #1209 is no longer offered

#### Scenario: Declined stays declined
- **WHEN** the receiver declined a wrong copy, and 72 hours pass
- **THEN** the leg keeps waiting for its own objekt

### Requirement: Offer upkeep
An open offer SHALL be marked Expired, and both parties notified, within 3 minutes of its 7-day expiry. An open offer whose specific objekt has left its owner's linked addresses SHALL be Cancelled, saying what left whose wallet (see `web-trade-offers` Who ended a cancelled offer), and both parties notified, unless the objekt was sent to the other party of the offer and is still with them (see `web-trade-offers` Objekts sent before the accept).

#### Scenario: Objekt sold on Market
- **WHEN** an open offer's give objekt is transferred to someone else
- **THEN** the offer shows Cancelled and says that the objekt left the sender's wallet, and both parties are notified

#### Scenario: Sent to the other party
- **WHEN** an open offer's give objekt is sent to the other party, who keeps it
- **THEN** the offer stays open, with that objekt marked as already sent

#### Scenario: Passed on by the receiver
- **WHEN** the other party then sends that objekt to somebody else
- **THEN** the offer shows Cancelled with the general reason, and its card says that the objekt was sent before the offer ended

### Requirement: Verification progress
The trade page SHALL show the trade's progress as a stepper of four steps, along the bottom of the status card (see Next-step banner). Each step is a slim segment with its label and detail on one line:
1. Proposed, with its date;
2. Accepted, with its date;
3. Transfers, with "n of m";
4. Complete, with its date once the trade completes.

While the trade is in progress, Proposed and Accepted SHALL be marked neutral grey, and Transfers SHALL be the only coloured step: indigo, or amber while a different copy waits on a decision, its label in the step's colour. A completed trade marks all four green. On a failed trade the Transfers step is marked red. On a cancelled trade the steps after the last one reached stay unmarked. A step with no detail shows only its label. The current step SHALL be announced as current, and each step as done or not yet, to assistive technology.

The trade page SHALL carry exactly one status chip, in the status card. Its colour follows the card's tone: indigo in progress, amber for a decision or a stuck objekt, green when completed, red when failed and grey when cancelled. On the trade page, "n of m" SHALL appear only in the stepper and the exchange's summary line. The summary "n of m transfers verified" SHALL appear on the accepted offer's card in chat, linking to the trade page. Progress SHALL update in open tabs without a reload, and the change to "n of m" SHALL be announced politely.

From `lg` up, a side panel SHALL sit beside the status card and the exchange, holding the Trading with card and the Timeline. Below `lg` both SHALL follow the exchange.

#### Scenario: One leg in
- **WHEN** the first of two legs verifies while both parties have the trade open
- **THEN** both pages show that leg's card with a green Verified chip and the Transfers step as "1 of 2" without a reload

#### Scenario: In progress colours
- **WHEN** the user opens a trade in progress with no decision pending
- **THEN** Proposed and Accepted are grey, Transfers is indigo, Complete is unmarked, and the only status chip on the page is in the status card

#### Scenario: Completed
- **WHEN** the user opens a completed trade
- **THEN** all four steps are green, the status chip reads Completed in green, and the side panel shows the Timeline

#### Scenario: Cancelled is grey throughout
- **WHEN** the user opens a cancelled trade
- **THEN** the status card, its chip and the legs' chips are grey, and nothing on the page is red

#### Scenario: Phone width
- **WHEN** the trade page is shown at 390 px
- **THEN** the side panel's cards follow the exchange, the columns stack, and the page doesn't scroll sideways

#### Scenario: Seen up to
- **WHEN** a leg is waiting and the indexer has read the chain up to 40 seconds ago
- **THEN** the leg's card shows its Waiting chip with no "transfers seen up to" line, and no indexer notice shows

### Requirement: Who sends first
The trade page SHALL suggest which party sends first, the same way to both. When only one party gives objekts (a cash buy or sale), that party is suggested. Otherwise:
- a banned party sends first, then a trade blocked one, when the other isn't under the same sanction (see The partner can't trade);
- on a tie, the party with more unfinished trades sends first;
- on a tie, the party with fewer verified trades sends first;
- on a tie, the newer account sends first.

When both parties give, the next-step banner SHALL carry the suggestion while it shows Your turn, saying it is a suggestion that stops neither party. Once the partner has sent everything they give, whoever was suggested, the Your turn banner SHALL say that the partner sent everything and that it is the viewer's turn, and SHALL carry no suggestion. In every other in-progress state, the trade's clock SHALL carry it in one line. It SHALL say when the suggested party has already sent ("You did, so it's their turn"). While the partner is the suggested party and has not sent everything they give, the Your turn banner SHALL say that the partner sends first and SHALL NOT say that it is the viewer's turn; the Inbox row and the chat strip SHALL say the same (see Deal line wording in `web-chat`). The trade SHALL still count as waiting on the viewer in Needs you, so it isn't forgotten if the partner never sends. The suggestion SHALL NOT block either party.

#### Scenario: Newer trader
- **WHEN** binary.bin has 31 verified trades and the user has 2, and neither has unfinished trades
- **THEN** the user's banner reads "We suggested you send first", and binary.bin's banner says the user sends first

#### Scenario: Unfinished outweighs verified
- **WHEN** binary.bin has 31 verified trades and 1 unfinished, and the user has 2 verified and none unfinished
- **THEN** both see that binary.bin was suggested to send first

#### Scenario: Suggested party sent
- **WHEN** the user was suggested, has sent everything they give, and binary.bin still owes
- **THEN** the user's banner shows Their turn, and the clock reads "We suggested you send first. You did, so it's their turn."

#### Scenario: Partner suggested first
- **WHEN** both parties give, neither has sent, the user owes SeoAh 203Z #722, and binary.bin was suggested to send first
- **THEN** the chip reads "In progress · they send first", the title "binary.bin sends first, then you send SeoAh 203Z #722", and the body "It's a suggestion: nothing stops either of you.", and the card still shows "Send to binary.bin in Cosmo" and offers Cancel trade

#### Scenario: Suggested partner sent part
- **WHEN** binary.bin was suggested first and one of the two objekts they give has verified
- **THEN** the user's banner still says binary.bin sends first

#### Scenario: Suggested partner sent everything
- **WHEN** binary.bin was suggested first, everything they give has verified, and the user still owes SeoAh 203Z #722
- **THEN** the chip reads "In progress · your turn", and the title "Your turn: send SeoAh 203Z #722 to binary.bin"

#### Scenario: Still counted as the user's turn elsewhere
- **WHEN** binary.bin was suggested first and has not sent, and the user owes an objekt they can send
- **THEN** My trades lists the trade under Needs you, and the conversation is listed and counted under Needs you, while its row and strip say "They send first" and "they send first"

#### Scenario: Trade blocked party
- **WHEN** staff trade block binary.bin while both parties of a running trade still owe, and the user has more unfinished trades
- **THEN** both pages have binary.bin sending first: binary.bin's banner reads "We suggested you send first", and the user's reads "Let binary.bin send first"

#### Scenario: Block lifted
- **WHEN** staff lift that block before either has sent
- **THEN** the suggestion follows the other rules again, and the user is suggested to send first

#### Scenario: The other party sent before the suggested one
- **WHEN** both parties give, the user was suggested to send first and still owes SeoAh 203Z #722, and everything binary.bin gives has verified
- **THEN** the user's banner reads "Your turn: send SeoAh 203Z #722 to binary.bin", then "binary.bin has sent everything, so it's your turn.", and nothing says it is a suggestion

### Requirement: Cancel locks after the first transfer
Either party SHALL be able to cancel an in-progress trade only while none of its legs is verified and it holds no received wrong copy that is waiting on the receiver or was declined (see Wrong copy sent). After that, Cancel trade SHALL show disabled in the actions menu with "Cancelling is locked after the first verified transfer", and the banner SHALL not offer it.

#### Scenario: Locked
- **WHEN** one leg has verified and the other party opens the trade page
- **THEN** Cancel trade can't be used, the menu shows it disabled with the locked note, and the banner doesn't offer it

#### Scenario: Locked by a wrong copy
- **WHEN** the giver has sent a wrong copy that the receiver has not accepted, and no leg is verified
- **THEN** neither party can use Cancel trade, and a request to cancel is refused

### Requirement: Stalled trades
72 hours after accept, each party whose turn it is SHALL be reminded, once per trade. It is a party's turn while the trade page's next step for them is Your turn (see Next-step states), unless both parties give, the partner is suggested to send first, and the partner has not sent everything they give (see Who sends first). While it is nobody's turn, the reminder SHALL be held, and SHALL go out once it is somebody's. A party skipped when the trade's reminder goes out SHALL NOT be reminded later.

A trade SHALL offer Report a problem in any of these cases:
- it is still in progress 3 days after accept;
- it has failed;
- it was cancelled and carries a top-up (see Report a cancelled money trade).

Report a problem files a report against the other party, with the trade attached.

#### Scenario: Reminder
- **WHEN** 72 hours pass after accept, only the user gives objekts, and their leg is still waiting
- **THEN** the user gets one reminder notification for that trade

#### Scenario: Report after a week
- **WHEN** a trade is still in progress 3 days after accept
- **THEN** its page offers Report a problem, which opens the report dialog with the trade attached

#### Scenario: Cancelled with no money
- **WHEN** a trade with no top-up is cancelled
- **THEN** its page offers no Report a problem, and a request to report it with the trade attached is refused

#### Scenario: Both still owe
- **WHEN** 72 hours pass after accept, neither party has sent, and binary.bin was suggested to send first
- **THEN** binary.bin gets the reminder, and the user gets none

#### Scenario: Suggested party has sent
- **WHEN** 72 hours pass after accept, binary.bin was suggested first and has sent everything, and the user still owes an objekt they can send
- **THEN** the user gets the reminder

#### Scenario: Different copy waits on the partner
- **WHEN** 72 hours pass after accept, and the user's only waiting leg holds a different copy that binary.bin has not decided on
- **THEN** nobody is reminded, and once binary.bin declines it, the user gets the reminder

#### Scenario: Cancel request open
- **WHEN** 72 hours pass after accept while a request to cancel is unanswered
- **THEN** nobody is reminded, and once it is declined or withdrawn, whoever's turn it is to send gets the reminder

#### Scenario: Objekt can't be sent
- **WHEN** 72 hours pass after accept, and the only objekt still owed can't be transferred
- **THEN** nobody is reminded until it can be

### Requirement: Indexer delay
The system SHALL know how far the indexer has read the chain: the time of the newest block whose transfers it has recorded, or, when a transfer is held waiting for its objekt's metadata, the time just before the oldest held transfer, whichever is earlier. It SHALL refresh this at least every 3 minutes. The indexer is **behind** when that time is more than 5 minutes old, or when it could not be determined for more than 5 minutes.

While the indexer is behind:
- every in-progress trade page SHALL show a notice once, as a neutral strip above the status card: transfers sent after a given time aren't seen yet, and nothing sent is lost;
- a trade SHALL NOT expire, and no stall reminder SHALL be sent, unless the indexer has read the chain past the moment the expiry or reminder was due;
- a request to cancel an in-progress trade, or to confirm a leg by hand (see Receiver confirms a leg), SHALL be refused with "We can't see the latest transfers yet. Try again in a few minutes."

The notice SHALL disappear, and these rules SHALL lift, within 3 minutes of the indexer catching up. Any expiry or reminder that was held SHALL then happen as usual.

#### Scenario: Indexer stalled
- **WHEN** the indexer has recorded nothing past 14:02 and it is now 15:30
- **THEN** every in-progress trade page shows, above the status card, that transfers after 14:02 aren't seen yet

#### Scenario: Notice not repeated
- **WHEN** the indexer is behind and the trade is past its expiry
- **THEN** the strip is the only place that explains the delay; the deadline and the Timeline say only that the end is paused

#### Scenario: Expiry held
- **WHEN** a trade reaches 14 days after accept while the indexer is 3 hours behind, and the giver's transfer happened 2 hours ago
- **THEN** the trade doesn't expire; once the indexer catches up, the leg verifies instead

#### Scenario: Cancel while behind
- **WHEN** a party who just received an objekt asks to cancel while the indexer is behind
- **THEN** the cancel is refused with the message, and the trade stays in progress

#### Scenario: Mark as received while behind
- **WHEN** a receiver confirms Mark as received while the indexer is behind
- **THEN** it is refused with the same message, and the leg stays waiting

#### Scenario: Caught up
- **WHEN** the indexer catches up
- **THEN** within 3 minutes the notice is gone, and cancel, Mark as received, expiry and reminders behave as before

#### Scenario: Held transfer holds the expiry
- **WHEN** the indexer has read the chain to 15:30, a giver's send of a fresh mint at 14:10 is held because Cosmo's metadata is down, and the trade's expiry falls at 14:30
- **THEN** the indexer counts as read only to just before 14:10, the trade doesn't expire, and once the send is replayed the leg verifies instead

### Requirement: Feedback
After a trade completes, each party SHALL be able to rate the other Positive, Neutral or Negative, and change that rating for 14 days after completion.

After a trade fails, only a party who **delivered** SHALL be able to rate the other, on the same terms, for 14 days after it ended. A party delivered when every leg they gave verified while the other party still owed at least one transfer. The other party SHALL NOT be able to rate that trade.

Trades in progress, cancelled trades and completed trades with a confirmed leg (see Receiver confirms a leg) SHALL NOT accept feedback. A failed trade with a confirmed leg SHALL take feedback from the party who delivered, as any failed trade does. Single ratings SHALL never be shown to anyone but their author; they count only toward totals.

#### Scenario: Rate a completed trade
- **WHEN** the user rates binary.bin Positive on completed T-1042
- **THEN** the page shows the user's rating, and binary.bin's positive share includes it

#### Scenario: Not completed
- **WHEN** a request rates a trade that is still in progress
- **THEN** it is refused

#### Scenario: Rate the party who never sent
- **WHEN** the user's leg of T-1042 verified, and the trade failed because binary.bin never sent theirs
- **THEN** the user's trade page offers the rating controls, and rating binary.bin Negative counts toward binary.bin's positive share

#### Scenario: The party who didn't deliver
- **WHEN** binary.bin opens that failed trade, or sends a request to rate it
- **THEN** no rating controls show, and the request is refused

#### Scenario: Confirmed trade
- **WHEN** a trade completes because the receiver confirmed one of its legs
- **THEN** neither party sees rating controls on its page, and a request to rate it is refused

#### Scenario: Failed after a confirmation
- **WHEN** the user confirms binary.bin's only leg (it went to the user's friend at the user's request), then the user never sends their own, and the trade fails
- **THEN** binary.bin's trade page offers the rating controls, and the user's shows none

### Requirement: Reputation
An account's reputation SHALL be:
- its count of completed trades with no confirmed leg (see Receiver confirms a leg), as this account;
- its count of **unfinished** trades: failed trades where it still owed at least one transfer while the other party had delivered everything they owed. An objekt that was stuck (see Objekts that can no longer be transferred) still counts as owed. The count also includes such trades where the side at fault was another account, if any address that side had linked when the trade was accepted is linked to this account now. Each trade counts at most once;
- its share of positive ratings among positive and negative ones (neutral ratings don't count), shown once it has at least one;
- the month the account was created.

It SHALL show as one line, for example "31 verified · 2 unfinished · 100% · since Mar 2025". The unfinished count SHALL show only when it is above 0, and SHALL explain itself to screen readers and on hover as failed trades where the account didn't send its part. An account with no completed trades reads "No verified trades yet", or for example "No verified trades · 1 unfinished" when it has unfinished ones. The line SHALL reflect a newly failed trade within 10 minutes. It SHALL show only where the account is already named.

#### Scenario: New trader
- **WHEN** a viewer sees a post by an account with no completed or unfinished trades
- **THEN** its line reads "No verified trades yet"

#### Scenario: Took and never sent
- **WHEN** rin.trades has 31 completed trades and 2 failed ones where they received and never sent back
- **THEN** their line reads "31 verified · 2 unfinished · …", with the positive share and month

#### Scenario: Same wallet, new account
- **WHEN** rin.trades has 1 unfinished trade, deletes the account, and 7 days later links the same Cosmo wallet to a new account
- **THEN** the new account's line reads "No verified trades · 1 unfinished"

#### Scenario: Good history stays behind
- **WHEN** an account with 31 completed trades unlinks a wallet, and another account links it once the 7-day wait is over
- **THEN** the other account's verified count doesn't change

#### Scenario: Stuck objekt
- **WHEN** a trade fails while the objekt rin.trades still owed was stuck, and the other party had delivered
- **THEN** rin.trades's unfinished count goes up by one, as for any trade they didn't deliver

#### Scenario: Both still owed
- **WHEN** a trade fails while both parties still owed at least one transfer
- **THEN** neither party's unfinished count changes

#### Scenario: Staff move
- **WHEN** an admin moves the wallet rin.trades failed to deliver from in T-1042 from rin.trades to rin.trades2
- **THEN** rin.trades2's line counts T-1042 as unfinished and none of rin.trades's verified trades, and rin.trades's line still counts T-1042

#### Scenario: Confirmed trade
- **WHEN** rin.trades has 31 completed trades, and a 32nd completes because the receiver confirmed one of its legs
- **THEN** rin.trades's line still reads "31 verified", and the partner's verified count doesn't change either

### Requirement: Objekts that can no longer be transferred
Within 3 minutes of the indexer recording that a specific objekt became non-transferable:
- an open offer naming it, unless it was sent to the other party and is still with them, SHALL be Cancelled, saying whose it was (see `web-trade-offers` Who ended a cancelled offer);
- a trade in progress with no leg verified yet SHALL be Cancelled with the reason "an objekt can no longer be transferred", releasing its reservations.

Both parties SHALL be notified. For a trade with something already sent, see Stuck legs.

#### Scenario: Before anything was sent
- **WHEN** an objekt the user gives in T-1042 becomes non-transferable, and no leg has verified
- **THEN** T-1042 shows Cancelled with "an objekt can no longer be transferred", and both parties are notified

#### Scenario: After the other side sent
- **WHEN** binary.bin's leg verified, and then the objekt the user still owes becomes non-transferable
- **THEN** both parties are notified, the trade stays in progress, the leg's card shows it's stuck, and the user's banner says it can't be sent right now

#### Scenario: Open offer
- **WHEN** an objekt the user gives in open offer O-882 becomes non-transferable
- **THEN** O-882 shows Cancelled, the other person's card says that the user's objekt can no longer be transferred, and both parties are notified

#### Scenario: Used by the person who received it
- **WHEN** mina sent the user SeoAh 203Z #722 while their offer was open, and the user then uses #722 so that it can't be transferred
- **THEN** the offer stays open, and accepting it records #722 as delivered

### Requirement: Trade page header
A trade's own page SHALL open with a breadcrumb in place of the Trade page header and tabs: Trade, My trades, then the trade number in monospace. Trade SHALL link to `/trade` and My trades to `/trade/mine`. Beside it, the page SHALL name the offer the trade came from, as a link to the conversation that holds it. The partner SHALL be shown in the Trading with card, not in a header row.

#### Scenario: Breadcrumb
- **WHEN** the user opens `/trade/mine/88`, accepted from offer O-250
- **THEN** the page starts with "Trade / My trades / T-88" and "from offer O-250", with no Trade page title or tab bar above it

#### Scenario: Address-only partner
- **WHEN** the user opens a trade with 0x9ca6…8b0d, who has no image and no nickname
- **THEN** the Trading with card shows the person placeholder avatar and "0x9ca6…8b0d" on one line, and no header row repeats the partner

#### Scenario: Copy address
- **WHEN** the user presses the copy button beside the partner's name in the Trading with card
- **THEN** the partner's full address is copied, and "Address copied" shows

#### Scenario: Back to My trades
- **WHEN** the user follows My trades in the breadcrumb
- **THEN** `/trade/mine` opens

### Requirement: Trade actions menu
The Trading with card's menu, and on phones the bottom bar's, SHALL hold Report a problem and, while the trade is in progress, Cancel trade. While Cancel trade can't be used, the menu SHALL also hold Ask to cancel (see Ask to cancel), unless a request is open: the status card then carries it. An action that can't be used yet SHALL show disabled with its reason:
- Report a problem, with the date it opens;
- Cancel trade, with "Cancelling is locked after the first verified transfer", or, while the indexer is behind, its refusal;
- Ask to cancel, after a decline, with the time it opens again.

A disabled action SHALL stay reachable by keyboard with its reason read out. With no action left, the menu SHALL not show.

#### Scenario: Cancel locked
- **WHEN** one leg has verified and the user opens the menu
- **THEN** Cancel trade shows disabled with "Cancelling is locked after the first verified transfer", followed by Ask to cancel

#### Scenario: Request open
- **WHEN** either party has asked to cancel and the user opens the menu
- **THEN** the menu holds no Ask to cancel, and the status card shows the request

#### Scenario: Report not open yet
- **WHEN** a trade accepted 3 days ago on Oct 10 is still in progress
- **THEN** Report a problem shows disabled with "Opens on Oct 17"

#### Scenario: Cancel while the indexer is behind
- **WHEN** no leg has verified and the indexer is behind
- **THEN** Cancel trade shows disabled with "We can't see the latest transfers yet. Try again in a few minutes."

#### Scenario: Completed trade
- **WHEN** the user opens a completed trade
- **THEN** no actions menu shows

### Requirement: Next-step banner
Under the breadcrumb (and the indexer strip, when shown), the trade page SHALL show one status card with a tone, the status chip, a title, one line of body, any payment line, a deadline, the action its state names, and the stepper. The card SHALL be the only place on the page that states the ended reason, and Accept and Decline for a different copy or a cancel request. The page SHALL fill at most one button as primary: Open chat is filled only when the card has no primary action.

#### Scenario: Ended reason once
- **WHEN** the user opens a trade cancelled because an objekt left the wallet
- **THEN** the grey card reads "Trade cancelled" with the reason, and no other line on the page repeats it

#### Scenario: Indexer behind once
- **WHEN** the indexer is behind and two legs are waiting
- **THEN** the notice shows once, in the strip above the card, and neither the card nor any leg repeats when transfers were last seen

#### Scenario: One primary
- **WHEN** the user opens a trade where it is their turn
- **THEN** the card has no filled button, and Open chat is the only filled button on the page

#### Scenario: Partner with two profiles
- **WHEN** it is the user's turn, and binary.bin also has the linked profile binary_b
- **THEN** the card reads "Send to binary.bin in Cosmo" and "or binary_b", with no button to copy anything

#### Scenario: Partner chose where to receive
- **WHEN** it is the user's turn, and binary.bin, who also has the linked profile binary_b, chose to receive at binary_b
- **THEN** the card reads "Send to binary_b in Cosmo", with no "or" line

#### Scenario: Make a new offer
- **WHEN** the user opens a cancelled trade
- **THEN** the card offers Make a new offer, which opens the offer builder for the same partner

### Requirement: Next-step states
While a trade is in progress, the banner SHALL show the first state that applies:
1. The partner asked to cancel: the viewer must answer.
2. The viewer asked to cancel, awaiting the partner.
3. A different copy the viewer received and must decide on.
4. Your turn: the viewer owes a transfer they can send.
5. Stuck: an objekt the viewer owes can't be sent.
6. A different copy the viewer sent, awaiting the partner.
7. Their turn.

An ended trade SHALL show completed, failed or cancelled.

#### Scenario: They asked to cancel
- **WHEN** binary.bin asked to cancel, and the user still owes a leg
- **THEN** the amber banner reads "binary.bin asked to cancel this trade", says objekts already sent are not returned automatically, and offers Decline and Accept, Accept asking for confirmation first

#### Scenario: You asked to cancel
- **WHEN** the user asked to cancel, and binary.bin hasn't answered
- **THEN** the amber banner reads "You asked binary.bin to cancel this trade", says the trade carries on until they answer, and offers Withdraw

#### Scenario: Cancelled by agreement
- **WHEN** the user opens a trade cancelled by agreement
- **THEN** the grey banner reads "Trade cancelled" and "You and binary.bin agreed to cancel this trade.", with Make a new offer

#### Scenario: Your turn, suggested first
- **WHEN** neither party has sent, and the user was suggested to send SeoAh 203Z #722 first
- **THEN** the card reads "Your turn: send SeoAh 203Z #722 to binary.bin", then "We suggested you send first. It's a suggestion: nothing stops either of you.", shows "Send to binary.bin in Cosmo", and offers Cancel trade

#### Scenario: Their turn
- **WHEN** every leg the user gives is verified, and binary.bin's leg is waiting
- **THEN** the banner reads "Waiting for binary.bin to send their part" and "Nothing to do on your side."

#### Scenario: Their turn after a week
- **WHEN** the same trade is still in progress 7 days after accept
- **THEN** the banner also offers Report a problem

#### Scenario: Different copy, you decide
- **WHEN** binary.bin sent #1188 for a leg asking for #722, and the copy is pending
- **THEN** the amber banner reads "binary.bin sent #1188, this trade asks for #722", shows the asked and sent copies side by side and when it counts as accepted, and offers Decline and Accept #1188, Accept asking for confirmation first

#### Scenario: A decision outranks your turn
- **WHEN** the user still owes a leg, and a different copy for a leg they receive is pending
- **THEN** the banner shows the decision, and once it is made, shows Your turn

#### Scenario: Different copy, they decide
- **WHEN** the user's only waiting leg holds a pending copy they sent
- **THEN** the amber banner reads "You sent #1188, this trade asks for #722", says binary.bin can accept it or the user can send #722, and when it counts as accepted, with no action

#### Scenario: Stuck
- **WHEN** binary.bin's leg verified, and the only objekt the user owes reads as non-transferable
- **THEN** the amber banner says the objekt can't be sent right now, and that the trade waits and ends as failed at its expiry if it still hasn't arrived

#### Scenario: Stuck beside a sendable leg
- **WHEN** the user owes two legs, one stuck and one they can send
- **THEN** the banner shows Your turn for the sendable one, with a warning line that the other can't be sent right now

#### Scenario: Completed
- **WHEN** the user opens a completed trade they can still rate
- **THEN** the green banner reads "Trade complete. How did it go?" with the rating controls

#### Scenario: Failed, delivered
- **WHEN** the user's leg verified, and the trade failed because binary.bin never sent theirs
- **THEN** the red banner reads "Trade failed" with the failed reason, the rating controls, and Report a problem

#### Scenario: Failed, not delivered
- **WHEN** binary.bin opens that same failed trade
- **THEN** their banner shows the failed reason and Report a problem, and no rating controls

#### Scenario: Cancelled by the partner
- **WHEN** binary.bin cancelled the trade
- **THEN** the grey banner reads "Trade cancelled" and "binary.bin cancelled this trade.", with Make a new offer

### Requirement: Next-step deadline
From the `sm` breakpoint up, the card's deadline SHALL sit at its trailing edge as a label over a value, with a short note under it. Below it, the label, the value and the note SHALL follow one another on one line between the status chip and the title, at the size of the body text, wrapping only where they don't fit. It reads:
- while in progress, "Ends", the time left until the trade's expiry, and its date;
- for a different copy, "Decide", the time left until it counts as accepted, and its date;
- on an ended trade that can be rated, "Rate by <date>" until the viewer has rated, then the date until which the rating can change;
- otherwise, "Ended" and when the trade ended.

Past the expiry while the indexer is behind, it SHALL read "Paused" with the date it was due, never a negative count.

#### Scenario: Ends in
- **WHEN** a trade accepted on Oct 8 is open on Oct 17
- **THEN** the deadline reads "Ends", "in 5 days", "Oct 22"

#### Scenario: Expiry held
- **WHEN** a trade passed its 14 days on Oct 22 while the indexer is behind
- **THEN** the deadline reads "Ends", "Paused", "Was Oct 22"

#### Scenario: Copy deadline
- **WHEN** a pending copy counts as accepted in 2 days
- **THEN** the receiver's deadline reads "Decide", "2 days left" and its date

#### Scenario: On a phone
- **WHEN** a trade accepted on Oct 8 is open on Oct 17 at 390 px
- **THEN** one line under the status chip reads "Ends in 5 days · Oct 22", starting where the title starts, and nothing of the deadline stands under the buttons

### Requirement: You give and You get
The trade page SHALL show the legs in one card, The exchange, with a summary line and two sides, You get first and then You give, side by side from `sm` and as tabs below it; on an ended trade, a side that moved reads You got or You gave. Each side SHALL say where it stands: Sent · verified, Waiting for them, You owe this, After you send, Different copy, Verified or Not sent. Each objekt SHALL be a small card in a grid that fits as many cards a row as the side's width allows, at least four, with:
- its art, carrying a status mark;
- the member;
- the collection code with the serial, or "any copy".

The status mark SHALL name the leg's status to assistive technology: Verified, Waiting, Send this (a leg the viewer owes and can send), Different copy, or Not sent (once the trade ended without it). A verified card's art SHALL be dimmed. A waiting leg whose objekt can no longer be transferred, or is away from its giver, SHALL carry a warning mark, and its warning SHALL show with the card when it is selected (see Selected objekt).

Within a side, cards SHALL group under a heading with a count, in this order: Send these, Decide on these (a different copy waits on the viewer), Can't be sent (an objekt the viewer owes that can't be transferred, which waits on nobody), Waiting for them, Verified, Not sent. A group with no card is left out.

Transaction hashes SHALL appear in the Timeline, not on the cards. A side with no objekt SHALL read "Nothing".

#### Scenario: Swap in progress
- **WHEN** the user's SeoAh 203Z #722 has verified and binary.bin still owes any copy of SeoAh 203Z
- **THEN** You give reads "Sent · verified" with #722 under Verified, dimmed with a Verified mark, You get reads "Waiting for them" with "any copy" under Waiting for them, and neither card shows a hash

#### Scenario: Your turn
- **WHEN** the user owes SeoAh 203Z #722 and has not sent it, and binary.bin was not suggested to send first
- **THEN** You give reads "You owe this" with #722 under Send these, and You get reads "After you send"

#### Scenario: Partner suggested first
- **WHEN** the user owes SeoAh 203Z #722, and binary.bin was suggested to send first and has not sent
- **THEN** You give reads "You owe this" with #722 under Send these, and You get reads "Waiting for them"

#### Scenario: Forty objekts
- **WHEN** the user opens a trade where they give 18 objekts and get 22, at 1440 px
- **THEN** every card of both sides fits in about one screen of The exchange, each side grouped by status with what needs the user first

#### Scenario: Cash buy
- **WHEN** the user buys an objekt for a top-up paid outside
- **THEN** You give shows the top-up's amount where its count would stand, then who pays it, outside the site and not verified, and You get shows the objekt

#### Scenario: Note
- **WHEN** the offer carried a note
- **THEN** the note is quoted at the foot of The exchange

#### Scenario: Owed but can't be sent
- **WHEN** the user owes Kotone 301A and it reads as non-transferable
- **THEN** its card sits under Can't be sent with its warning mark, and neither Needs you nor Waiting counts it

#### Scenario: Art opens the drawer
- **WHEN** the user picks an objekt's card and chooses View objekt
- **THEN** the objekt drawer opens for that collection

#### Scenario: Away mark
- **WHEN** Kotone 301A, which binary.bin owes, is away from binary.bin's wallet
- **THEN** its card under Waiting for them carries the warning mark, and selecting it shows that it left and when the trade breaks

#### Scenario: Ended
- **WHEN** the user opens a completed trade
- **THEN** the sides read You got and You gave

#### Scenario: Cancelled before anything moved
- **WHEN** the user opens a trade cancelled before any leg verified
- **THEN** the sides still read You get and You give, each "Not sent", with every card under Not sent, since a side counts as moved only once one of its legs verified, or its top-up on a completed trade

### Requirement: Rating on the trade page
Rating controls SHALL show only in the status card of a completed or failed trade that the viewer can rate, with the date until which the rating can change. While the trade is in progress, no rating control SHALL show, and the Timeline's last row SHALL say rating opens once every transfer verifies.

#### Scenario: In progress
- **WHEN** the user opens an in-progress trade
- **THEN** no rating control shows, disabled or not

#### Scenario: Window closed
- **WHEN** the user opens a trade that completed 20 days ago
- **THEN** the card reads "Trade complete" with "Feedback for this trade has closed."

### Requirement: Trade page on phones
Below `sm`:
- the stepper SHALL keep all four steps with their labels;
- You get and You give SHALL be two toggle buttons, in that order, one pressed at a time, each naming its count, or its top-up's amount when it holds money and no objekt, with the exchange's filters under them and four cards a row; the tab opens on the side holding what needs the viewer, else You get;
- the Trading with card and the Timeline SHALL follow the exchange, the Timeline folded behind a disclosure that reads "Timeline", the next event as "Next: …", and a chevron;
- a bar held at the bottom of the screen SHALL carry the state's primary action (Decline and Accept for a different copy, otherwise Open chat), plus Open chat when it is not the primary, and the actions menu, each at least 44 px tall;
- the status card SHALL not repeat a button the bar carries.

The page SHALL not scroll sideways.

#### Scenario: Phone width
- **WHEN** the trade page is shown at 390 px
- **THEN** You get and You give are tabs over four cards a row, the bottom bar holds the primary action and the menu, and the page doesn't scroll sideways

#### Scenario: Tab with what needs you
- **WHEN** the user opens at 390 px a trade where a different copy from binary.bin waits on them and they owe nothing
- **THEN** the You get tab is open

#### Scenario: Your turn on a phone
- **WHEN** it is the user's turn at 390 px
- **THEN** the card shows "Send to binary.bin in Cosmo" with nothing to copy, and the bottom bar holds Open chat, filled, and the menu

#### Scenario: Folded timeline
- **WHEN** the user opens the Timeline disclosure at 390 px
- **THEN** every Timeline row shows, and the chevron cue was visible before it opened

#### Scenario: Nothing needs the viewer
- **WHEN** the user opens at 390 px a trade where both sides are verified
- **THEN** the You get tab is open

### Requirement: Trading with
The side panel SHALL open with a Trading with card: the partner's avatar as it shows elsewhere (their image, else the person placeholder or initial), their name on one line linking to their profile, a button that copies their address, and when they started trading. Reputation SHALL show as three figures (verified, unfinished, positive), with unfinished in amber when above zero. The card SHALL end with Open chat, View profile and the actions menu.

#### Scenario: Reputation figures
- **WHEN** the partner has 5 verified trades, 1 unfinished and 67% positive ratings
- **THEN** the card shows Verified 5, Unfinished 1 in amber, and Positive 67%

#### Scenario: New trader
- **WHEN** the partner has no verified trades and nothing unfinished
- **THEN** the figures give way to the same "New" mark the reputation line uses

### Requirement: Trade timeline
The side panel SHALL hold one Timeline for every trade state, in time order: Proposed, Accepted, the verified transfers, each different copy's arrival and deadline, and each cancel request with how it was answered or withdrawn. Transfers by one party verified on the same day SHALL fold into one row ("You sent 14 of 18", "binary.bin sent 7 of 22") that opens to each transfer with its objekt, serial and hash; a day with a single transfer from that party shows it as its own row with its hash. While in progress it adds the reminder, Report a problem opening, Today, the expiry (saying how it would end) and rating, undated. Once ended it adds how it ended and when rating closes. Past rows are done, Today indigo, later rows hollow.

#### Scenario: Mid-trade
- **WHEN** a trade accepted 4 days ago has one verified transfer, by the user
- **THEN** the Timeline lists Accepted, "You sent …" with its hash, the reminder, Today, Report a problem opens, the expiry and Rate the trade, past rows done, Today indigo and later rows hollow

#### Scenario: Many transfers in a day
- **WHEN** the user's 14 transfers verified on Oct 25
- **THEN** the Timeline shows one row "You sent 14 of 18" dated Oct 25, which opens to the 14 transfers, each with its serial and hash

#### Scenario: Expiry would fail
- **WHEN** one leg has verified, or a different copy is held
- **THEN** the expiry row reads "Ends as failed if still unfinished"

#### Scenario: Expiry would cancel
- **WHEN** no leg has verified and no different copy is held
- **THEN** the expiry row reads "Ends as cancelled if still unfinished"

#### Scenario: Completed
- **WHEN** the user opens a completed trade
- **THEN** the Timeline lists Proposed, Accepted, the transfers by day with their hashes, and Completed with its date

#### Scenario: Cancelled by agreement
- **WHEN** the user opens a trade binary.bin asked to cancel on Oct 30 at 11:22 and the user accepted at 11:27
- **THEN** the Timeline lists the verified transfers, "binary.bin asked to cancel" at 11:22, and "Cancelled by agreement" at 11:27

#### Scenario: Request the trade outlived
- **WHEN** binary.bin asked to cancel, and the last leg verified before the user answered
- **THEN** the Timeline shows "binary.bin asked to cancel" with "No answer before the trade ended", and Completed

#### Scenario: Paused expiry
- **WHEN** the expiry has passed while the indexer is behind
- **THEN** the expiry row is marked paused, not done, and sits before Today

#### Scenario: Full rules
- **WHEN** the user opens the Timeline's How trades work link
- **THEN** the rules for reminders, different copies, Report a problem and expiry show

### Requirement: Objekt away from the giver
When the indexer first records that a reserved objekt of a waiting leg left the giver for someone other than the receiver, both parties SHALL be notified once, naming it by serial and giving when the trade breaks (72 hours after it left). While it stays away, its leg card and the next-step banner SHALL show that time to both parties. When it comes back, is delivered or is confirmed, the warning SHALL go away with no new notification.

While a leg the viewer receives is away, the trade page SHALL also tell the receiver that a Cosmo profile they link before the deadline counts as theirs, linking to their profiles page, and SHALL offer Mark as received (see Receiver confirms a leg) for a delivery made somewhere else. The giver SHALL see neither.

#### Scenario: Told when it leaves
- **WHEN** binary.bin's leg verified, and the user moves Kotone 301A, which they owe, to another wallet at 01:16
- **THEN** within 3 minutes the user is notified that their #301 left their wallet and to bring it back or send it by 01:16 three days later, and binary.bin that the user's #301 left their wallet and the trade ends unless it's back or delivered by then

#### Scenario: Warning on the trade page
- **WHEN** binary.bin opens that trade while Kotone 301A is away
- **THEN** the leg's card and the banner say it left the user's wallet and give the deadline

#### Scenario: Back in time
- **WHEN** Kotone 301A returns to the user's wallet 2 minutes later
- **THEN** the warning disappears from the trade page within 3 minutes, and no one is notified again

#### Scenario: Left twice
- **WHEN** Kotone 301A leaves, comes back, then leaves again an hour later
- **THEN** both parties are notified again, and the new deadline counts from the second move

#### Scenario: Sent to the receiver's other profile
- **WHEN** the user receives Kotone 301A, binary.bin sends it to a Cosmo profile of the user's that isn't linked yet, and the user links that profile before the deadline
- **THEN** within 3 minutes the leg shows Verified, and the warning is gone

#### Scenario: Link or confirm hint
- **WHEN** the user opens a trade where Kotone 301A, which they receive, is away from binary.bin
- **THEN** the page says a profile they link before the deadline counts, with a link to their profiles page, and offers Mark as received; binary.bin's page shows neither

### Requirement: Narrowing the exchange
The exchange SHALL offer, above its sides, filter chips with counts (All, Needs you, Waiting, Verified), a Grid or List switch, and a find box. Needs you keeps legs the viewer owes and can send and different copies waiting on them. Find keeps cards whose member or collection code holds the text. List shows one line per objekt: art, member, code, serial and status. Narrowing changes only what shows; it SHALL reset when the page is opened again.

#### Scenario: Needs you
- **WHEN** the user owes 4 objekts and 2 different copies wait on them, among 40 legs
- **THEN** the Needs you chip reads 6, and picking it leaves the 4 under Send these and the 2 under Decide on these

#### Scenario: Find
- **WHEN** the user types "seoah" in the find box
- **THEN** only SeoAh cards show on both sides, grouped as before

#### Scenario: Nothing left
- **WHEN** the filters leave a side empty
- **THEN** that side says nothing matches, and offers to show all

#### Scenario: List
- **WHEN** the user switches to List
- **THEN** each objekt is one line with its serial and status, in the same groups

### Requirement: Send these by profile
When the viewer has more than one linked Cosmo profile and the specific objekts they still owe sit on more than one of them, Send these SHALL split into one group per profile, headed with the profile's name and its count, so the viewer sends from one account at a time. An any-copy leg, which no single profile holds, stays in a group of its own after them.

#### Scenario: Two accounts
- **WHEN** the user owes 4 objekts, 3 held by izrin96 and 1 by izrin96_b
- **THEN** Send these shows "From izrin96 · 3" and "From izrin96_b · 1"

#### Scenario: One account
- **WHEN** the user owes 4 objekts, all held by izrin96
- **THEN** Send these is one group with no profile heading

### Requirement: Selected objekt
Picking a card SHALL select it and show it in a Selected panel at the top of the side panel from `lg`, and in a sheet below it: its art, member, code and serial, the side, its status, a line on what happens next (a different copy names the serial sent instead; an away objekt says when the trade breaks; a stuck one says it can't be sent), and View objekt, which opens the objekt drawer. A selected card SHALL be marked as pressed.

#### Scenario: Pick a different copy
- **WHEN** the user picks SeoAh 203Z, for which binary.bin sent #801 instead of #722
- **THEN** the Selected panel shows SeoAh 203Z #722, Different copy, and that #801 was sent instead

#### Scenario: Drawer
- **WHEN** the user picks a card and chooses View objekt
- **THEN** the objekt drawer opens for that collection

#### Scenario: Phone
- **WHEN** the user taps a card at 390 px
- **THEN** a sheet shows the same details, and closing it returns focus to the card

### Requirement: Show what needs you
While the viewer owes a leg they can send or a different copy waits on them, the status card SHALL offer "Show the N that need you", N counting both. It SHALL set the exchange's Needs you filter and move to The exchange.

#### Scenario: Six to do
- **WHEN** the user owes 4 objekts and 2 different copies wait on them
- **THEN** the status card offers "Show the 6 that need you", and choosing it shows only those 6 in The exchange

#### Scenario: Nothing to do
- **WHEN** it is the partner's turn and nothing waits on the user
- **THEN** the status card offers no such button

### Requirement: Receiver confirms a leg
While a trade is in progress, the receiver of a waiting leg SHALL be able to close it as **confirmed**: received with no transfer the tracker matched. Only the receiver SHALL be able to confirm, only while the leg is waiting with no wrong copy on it waiting for an answer, and only after confirming in a dialog that says the trade won't count as verified or, once it completes, take feedback, and that to call the deal off they ask to cancel instead (see Ask to cancel). The dialog SHALL also say that an objekt just sent to a linked profile shows as verified by itself in a few minutes. A refused request SHALL leave the trade unchanged. A confirmation SHALL not be undone.

Before it closes the leg, the system SHALL read every transfer mined before the request, waiting up to 20 seconds. It SHALL refuse the request when the giver has sent the receiver an objekt of the leg's collection that fits a waiting leg between the two, in this trade or another, or is a wrong copy for one, and that trade didn't show it when the request was made. The refusal SHALL say that a delivery has arrived and that the trade updates in a few minutes. When the system can't tell whether every transfer is read, it SHALL refuse as while the indexer is behind (see Indexer delay).

#### Scenario: Confirm a leg
- **WHEN** the user receives Kotone 113Z from binary.bin, it went to a friend's profile at the user's request, and the user chooses Mark as received and confirms
- **THEN** the leg closes as confirmed, progress counts it, and its objekt is no longer reserved

#### Scenario: Last leg
- **WHEN** the user confirms the only leg still waiting
- **THEN** the trade shows Completed, and both parties are notified

#### Scenario: Not the receiver
- **WHEN** the giver, or an account outside the trade, asks to confirm the leg
- **THEN** it is refused, and the trade is unchanged

#### Scenario: Already closed
- **WHEN** the user asks to confirm a leg that verified, broke or ended with its trade a moment earlier
- **THEN** it is refused, and the trade page shows the leg as it now stands

#### Scenario: A wrong copy waits on the leg
- **WHEN** binary.bin sent a different copy for the leg and the user hasn't accepted or declined it
- **THEN** Mark as received doesn't show, and a request to confirm the leg is refused until the copy is decided

#### Scenario: Dismissed dialog
- **WHEN** the user chooses Mark as received and then cancels the dialog
- **THEN** nothing changes

#### Scenario: Calling the deal off
- **WHEN** the user opens Mark as received on a leg binary.bin never sent, because the two agreed to redo the deal
- **THEN** the dialog says that to call the deal off they ask to cancel instead, and Mark as received is only for objekts they did get

#### Scenario: Just sent
- **WHEN** binary.bin sent Kotone 113Z to the user's linked profile a minute ago, the leg still shows Waiting, and the user confirms Mark as received
- **THEN** it is refused with "It has arrived at your profile. This trade shows it in a few minutes.", and the leg then verifies as usual, so the trade can still count as verified

#### Scenario: One of two copies sent
- **WHEN** binary.bin owes the user two copies of Nien 205Z, any serial, has sent one a minute ago, and the user confirms Mark as received on either of them
- **THEN** it is refused, one leg verifies with that transfer, and the other stays Waiting

#### Scenario: Verified during the request
- **WHEN** binary.bin owes the user two copies of Nien 205Z, any serial, has sent one, the user confirms Mark as received on one of them, and the other verifies with that transfer before the request is done
- **THEN** it is refused, and that leg stays Waiting

#### Scenario: Two trades owe the same collection
- **WHEN** two trades with binary.bin each owe the user one Nien 205Z, any serial, one was sent a minute ago, and the user confirms Mark as received in the newer trade
- **THEN** it is refused; the older trade's leg verifies with that transfer, and after that the user can confirm the newer one

#### Scenario: A different copy just sent
- **WHEN** the trade asks for SeoAh 203Z #722, binary.bin sent #801 a minute ago, and the user confirms Mark as received before the trade shows it
- **THEN** it is refused, and the user is then asked to accept or decline #801

#### Scenario: A different copy already declined
- **WHEN** the user declined #801, later got #722 at a friend's profile, and confirms Mark as received
- **THEN** the leg closes as confirmed

#### Scenario: Dialog
- **WHEN** the user opens Mark as received
- **THEN** the dialog says that an objekt just sent to a profile they linked shows as verified by itself in a few minutes

### Requirement: What a confirmed leg counts as
A confirmed leg SHALL count as a verified transfer for progress ("n of m"), completion, the cancel lock and the unfinished count. A trade with a confirmed leg SHALL not count toward either party's verified trades, and a completed one SHALL take no feedback (see Reputation, Feedback). The giver SHALL be notified when a leg they give is confirmed; once the trade completes, both parties SHALL get the completed note instead, with no Leave feedback action.

#### Scenario: Cancel after a confirmation
- **WHEN** the user confirms one leg of a trade where nothing else verified
- **THEN** Cancel trade shows disabled with the locked note for both parties

#### Scenario: Giver told
- **WHEN** the user confirms one of two waiting legs binary.bin gives
- **THEN** binary.bin is notified that the user marked it as received, and the trade stays in progress

#### Scenario: Unfinished still counts
- **WHEN** the user confirms binary.bin's only leg, then never sends their own, and the trade fails at its expiry
- **THEN** the user's unfinished count goes up by one, as if binary.bin's leg had verified on-chain

### Requirement: Confirmed legs on the trade page
A confirmed leg's card SHALL sit under Verified, dimmed, with the status mark Confirmed. The Selected panel and the Timeline SHALL read "Confirmed by {receiver}" with when it was confirmed, and no transaction hash. The status card of a completed trade with a confirmed leg SHALL say it won't count toward verified trades, in place of the rating controls.

#### Scenario: Confirmed card
- **WHEN** binary.bin opens a trade where the user confirmed Kotone 113Z
- **THEN** its card is under Verified with the Confirmed mark, and selecting it shows "Confirmed by" the user's name and the time, with no hash

#### Scenario: Timeline
- **WHEN** the user opens a trade with one leg verified on-chain and one confirmed
- **THEN** the Timeline shows the transfer with its hash, and a separate "Confirmed by" row with no hash

#### Scenario: Completed with a confirmation
- **WHEN** the user opens a trade that completed with a confirmed leg
- **THEN** the green status card reads that the trade is complete and won't count toward verified trades, with no rating controls

### Requirement: Ask to cancel
While a trade is in progress and the viewer can't cancel it alone (Cancel locks after the first transfer, or the indexer is behind), either party SHALL be able to ask to cancel it, after a dialog that says objekts already sent are not returned automatically. A trade SHALL hold at most one open request. The asker SHALL be able to withdraw it while it waits, which notifies nobody. After a decline, the same party SHALL be able to ask again only 24 hours later.

#### Scenario: Ask
- **WHEN** one leg of T-516 has verified, and the user chooses Ask to cancel and confirms
- **THEN** the request is open, binary.bin is notified, and the user's page shows that they asked

#### Scenario: Only one at a time
- **WHEN** binary.bin already asked to cancel T-516, and the user sends a request to ask too
- **THEN** it is refused, and the user's page shows binary.bin's request to answer

#### Scenario: Withdraw
- **WHEN** the user withdraws their request before binary.bin answers
- **THEN** the request is gone from both pages, the trade carries on, and nobody is notified

#### Scenario: Asking again after a decline
- **WHEN** binary.bin declined the user's request 3 hours ago
- **THEN** Ask to cancel shows disabled with the time it opens again, and a request to ask is refused

#### Scenario: Cancel still open
- **WHEN** no leg has verified, no wrong copy is held, and the indexer is caught up
- **THEN** the menu offers Cancel trade, not Ask to cancel

### Requirement: Answer a cancel request
Only the party who did not ask SHALL be able to answer, while the trade is in progress and the request is open. Accept SHALL ask for confirmation, saying objekts already sent are not returned automatically, then end the trade Cancelled with the reason "cancelled by agreement", release every reservation and notify the asker. Decline SHALL close the request and notify the asker; the trade carries on. A refused answer SHALL leave the trade unchanged.

#### Scenario: Accept
- **WHEN** binary.bin asked to cancel T-516, and the user accepts and confirms
- **THEN** T-516 shows Cancelled with "cancelled by agreement", binary.bin is notified, and its open legs close

#### Scenario: Decline
- **WHEN** the user declines binary.bin's request
- **THEN** the trade stays in progress, binary.bin is notified that the user declined, and the request is gone from both pages

#### Scenario: Asker answers their own request
- **WHEN** the party who asked sends a request to accept it
- **THEN** it is refused, and the trade is unchanged

#### Scenario: Withdrawn meanwhile
- **WHEN** the user accepts a request that binary.bin withdrew a moment earlier
- **THEN** it is refused, and the trade page shows the trade as it now stands

#### Scenario: Last leg verified first
- **WHEN** the last waiting leg verifies just before the user accepts
- **THEN** the accept is refused, and the trade shows Completed

### Requirement: What an agreed cancel counts as
A trade cancelled by agreement SHALL count as cancelled everywhere: toward neither party's verified nor unfinished trades, with no feedback, and with Report a problem only when it carries a top-up (see Report a cancelled money trade). Legs that verified SHALL keep their transfers on the page and in the Timeline. Waiting legs, and any wrong copy still pending on them, SHALL close without being accepted. Returning what was sent SHALL be left to the two parties.

#### Scenario: Nobody at fault
- **WHEN** T-516 is cancelled by agreement after the user's 6 legs verified
- **THEN** neither party's verified or unfinished count changes, and neither page offers rating controls

#### Scenario: Sent objekts on record
- **WHEN** the user opens T-516 after the agreed cancel
- **THEN** the six verified transfers still show with their hashes in the exchange and the Timeline, and none of the other legs is reserved

#### Scenario: Agreed, with money
- **WHEN** binary.bin was to pay the user $40.00 in T-516, the user's 6 legs verified, and both agreed to cancel
- **THEN** both pages offer Report a problem for 14 days, and still no rating controls

### Requirement: Received objekts leave want lists
When a trade leg is verified, by its transfer, by the receiver marking it received, or by an accepted different copy, the want count of the leg's collection (see `web-lists` Want count) SHALL go down by one on each of the receiver's want lists whose Remove objekts I get in a trade switch is on, where it was added by hand before the leg verified, and at zero the collection SHALL leave the list. Each verified leg SHALL lower it once, also when several verify at the same time. It SHALL happen with the verification, whether or not the trade then completes, and never when an offer is accepted. Entries on lists with the switch off, and entries a rule added, SHALL stay.

#### Scenario: Transfer verified
- **WHEN** the user's want list "binary hunt" has the switch on and holds Kim Lip 201A, and a leg sending the user Kim Lip 201A is verified
- **THEN** Kim Lip 201A is no longer on "binary hunt", and the partner no longer sees it as something the user wants

#### Scenario: Marked as received
- **WHEN** the user marks that leg as received
- **THEN** Kim Lip 201A leaves "binary hunt" as it does on a verified transfer

#### Scenario: Two want lists
- **WHEN** Kim Lip 201A is on "binary hunt" (switch on) and on "keepers" (switch off), and the leg is verified
- **THEN** it leaves "binary hunt" and stays on "keepers"

#### Scenario: Wanted through a rule
- **WHEN** "binary hunt" wants Kim Lip 201A only through a rule, and the leg is verified
- **THEN** no entry is removed by the trade, and the rule decides as it does today

#### Scenario: Added back after the trade
- **WHEN** Kim Lip 201A left "binary hunt" when its leg was verified, the user adds it to "binary hunt" again, and another leg of the same trade is then verified
- **THEN** Kim Lip 201A stays on "binary hunt"

#### Scenario: Switch turned on later
- **WHEN** the user received Kim Lip 201A while the switch on "keepers" was off, turns the switch on, and another leg of the same trade is then verified
- **THEN** Kim Lip 201A stays on "keepers"

#### Scenario: A copy accepted at expiry
- **WHEN** the trade expires unfinished and a different copy of Kim Lip 201A waiting on the user's leg is accepted automatically
- **THEN** Kim Lip 201A leaves "binary hunt", though the trade did not complete

#### Scenario: The trade does not complete
- **WHEN** the leg to the user is verified and the user's own leg is never sent, so the trade ends as failed
- **THEN** Kim Lip 201A stays off "binary hunt"

#### Scenario: Wanted three times
- **WHEN** "binary hunt" (switch on) wants Kim Lip 201A 3 times, and a leg sending the user one copy is verified
- **THEN** "binary hunt" wants it 2 times

#### Scenario: Two copies in one trade
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and two legs of one trade, each sending the user a copy, are verified together
- **THEN** "binary hunt" wants it once

#### Scenario: Two trades at the same moment
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and two trades each verify a copy to the user at the same moment
- **THEN** "binary hunt" wants it once

#### Scenario: More copies than wanted
- **WHEN** "binary hunt" wants Kim Lip 201A once, and two copies to the user are verified
- **THEN** it leaves "binary hunt", and nothing else changes

#### Scenario: Copies on the way
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and the user accepts an offer giving two copies
- **THEN** it still wants 3 until a leg is verified

#### Scenario: By hand and through a rule
- **WHEN** "binary hunt" wants Kim Lip 201A once by hand and also through a rule, and the leg is verified
- **THEN** the hand-added one leaves, and the rule decides as it does today

### Requirement: Still on a want list
On the trade page, You get SHALL list each collection the viewer received in a verified leg that was, before the leg verified, and still is a hand-added entry on one of their want lists with the switch off. Each list SHALL have one box, which names the list once and holds a line for each such objekt, with its want count when above 1, and Remove, which reads "Remove all {count}" when the count is above 1 and names its objekt to assistive technology. Under its lines the box SHALL hold, once, Remove what I get in trades, with a line saying that it takes off this list what this trade delivered and does the same for later trades. When a line goes, keyboard focus SHALL move to the next Remove in its box, else to the heading of The exchange. Remove SHALL take the collection off, whatever its count. Remove what I get in trades SHALL turn the list's switch on and lower each collection the page lists for that list by the copies of it this trade has delivered to the viewer, taking it off at zero. While the switch stays on, repeating it SHALL lower nothing more. The message after each SHALL say whether the collection left the list or its count went down, and after Remove what I get in trades also that later trades will do this too. The partner SHALL never see the line.

#### Scenario: Offered after the trade
- **WHEN** the user received HaSeul 302Z in a verified leg, and it is on their want list "keepers", whose switch is off
- **THEN** You get has a box that says what is still on their want list "keepers", with HaSeul 302Z and its Remove, and Remove what I get in trades under it

#### Scenario: Remove
- **WHEN** the user activates Remove on that line
- **THEN** HaSeul 302Z leaves "keepers", the line goes, and the switch on "keepers" stays off

#### Scenario: Always remove
- **WHEN** the user activates Remove what I get in trades
- **THEN** HaSeul 302Z leaves "keepers" and the switch on "keepers" is on

#### Scenario: Always remove with two lines
- **WHEN** the user received HaSeul 302Z and HeeJin 301Z, both still on "keepers", and activates Remove what I get in trades in the box of "keepers"
- **THEN** both leave "keepers", both lines go, and the switch on "keepers" is on

#### Scenario: Added after the trade
- **WHEN** the user adds HaSeul 302Z to "keepers" a week after its leg was verified
- **THEN** the trade page shows no line for it

#### Scenario: Not yet verified
- **WHEN** the leg sending the user HaSeul 302Z is still waiting
- **THEN** You get shows no such line

#### Scenario: The partner's view
- **WHEN** the partner opens the same trade
- **THEN** their You give shows no such line

#### Scenario: Wanted three times
- **WHEN** the user received one HaSeul 302Z in a verified leg, and "keepers", whose switch is off, wants it 3 times
- **THEN** its line in the box of "keepers" reads HaSeul 302Z, wanted 3 times, and offers Remove all 3

#### Scenario: Remove with a count
- **WHEN** the user activates Remove all 3 on that line
- **THEN** HaSeul 302Z leaves "keepers" completely, and the switch stays off

#### Scenario: Always remove with a count
- **WHEN** the user instead activates Remove what I get in trades
- **THEN** "keepers" wants HaSeul 302Z 2 times, its switch is on, the line goes, and the message says the count went down

#### Scenario: Two copies delivered, one added since
- **WHEN** a trade delivered two copies of HaSeul 302Z, "keepers" wanted it 3 times then, and the user has raised it to 4 since
- **THEN** the line says it is wanted 4 times

#### Scenario: A copy verified at the same moment
- **WHEN** the user activates Remove what I get in trades while another copy in the same trade is being verified
- **THEN** both copies lower the count

#### Scenario: Always remove sent twice
- **WHEN** the same Remove what I get in trades request reaches the server twice
- **THEN** "keepers" wants HaSeul 302Z 2 times

#### Scenario: Three objekts on one list
- **WHEN** the user received HaSeul 302Z, HeeJin 301Z and Choerry 303Z, all still on "keepers"
- **THEN** You get shows one box for "keepers" with three lines, each with its Remove, and Remove what I get in trades once

#### Scenario: One objekt on two lists
- **WHEN** the user received HaSeul 302Z, which is still on "keepers" and on "someday"
- **THEN** You get shows a box for each list, each with HaSeul 302Z

#### Scenario: Read out
- **WHEN** a screen reader reaches the buttons of a box with two objekts
- **THEN** it reads "Remove HaSeul 302Z" and "Remove HeeJin 301Z", not "Remove" twice

### Requirement: Receive at on the trade page
A party of an in-progress trade SHALL see "Receive at" at the head of You get when they get at least one objekt in it and had two or more profiles linked when the trade was accepted. It SHALL offer those profiles, each by its nickname or, with none, its shortened address, and SHALL start on the profile the party chose in their offer (see Receive at in the offer builder), else on their default profile.

#### Scenario: Two profiles
- **WHEN** rin, with rin.main (default) and rin.alt linked, opens a trade in progress where they get two objekts
- **THEN** the head of You get reads "Receive at · rin.main", offering rin.main and rin.alt

#### Scenario: Chosen in the offer
- **WHEN** rin sent the offer with Receive at rin.alt, and binary.bin accepted it
- **THEN** rin's trade page reads "Receive at · rin.alt"

### Requirement: When Receive at is not shown
A profile linked after the trade was accepted SHALL not be offered under Receive at. A party with one such profile, a party who gets nothing in the trade, and a trade that has ended SHALL show no Receive at.

#### Scenario: One profile
- **WHEN** a party with one linked profile opens a trade in progress
- **THEN** no Receive at shows

#### Scenario: Gets nothing
- **WHEN** rin, with two linked profiles, opens a trade in progress where they get no objekt
- **THEN** no Receive at shows

#### Scenario: Linked after accept
- **WHEN** rin links rin.third after the trade was accepted
- **THEN** Receive at offers only rin.main and rin.alt

#### Scenario: Trade ended
- **WHEN** rin opens a completed trade
- **THEN** no Receive at shows

### Requirement: Choosing where to receive
Choosing a profile under Receive at SHALL save at once and SHALL be the profile the partner's next-step card names (see Next-step banner), on the partner's next refresh of the trade. Until the party chooses, the partner's card SHALL read as with no choice. A party SHALL be able to change the choice until the trade ends, and a change SHALL send no notification and add no timeline row.

#### Scenario: Choose another profile
- **WHEN** rin chooses rin.alt under Receive at
- **THEN** it saves at once, binary.bin's card reads "Send to rin.alt in Cosmo" on its next refresh, and no notification or timeline row is added

#### Scenario: Not chosen yet
- **WHEN** rin has not touched Receive at
- **THEN** binary.bin's card reads "Send to rin.main in Cosmo" and "or rin.alt"

### Requirement: What Receive at leaves unchanged
A transfer to any of the party's linked profiles SHALL still verify a leg, whatever they chose under Receive at. A request naming a profile the party did not have linked when the trade was accepted, or for a trade that has ended, SHALL be refused and change nothing.

#### Scenario: Sent to the default anyway
- **WHEN** binary.bin sends the objekt to rin.main after rin chose rin.alt
- **THEN** the leg verifies as it does today

#### Scenario: Profile not offered
- **WHEN** a request sets rin's receiving profile to an address rin did not have linked when the trade was accepted
- **THEN** it is refused and rin's choice is unchanged

### Requirement: Payment line on the next step
In a trade in progress with a top-up, the banner SHALL tell the payer, on Your turn and Their turn, to agree with the payee when to pay the amount outside the site if they haven't paid yet, and the payee, on Your turn only, to agree on payment before they send. Neither line SHALL tell the payer to pay before the payee has sent, nor say who goes first. On Your turn it SHALL be a line of its own under the body; on Their turn it SHALL replace "Nothing to do on your side." Both lines SHALL say the site can't see payments. The site SHALL keep no paid state, so the payer's line stays while those states last.

#### Scenario: The buyer waits
- **WHEN** the user bought an objekt from binary.bin for $10.00, and binary.bin has not sent it
- **THEN** the banner reads "Waiting for binary.bin to send their part", then "If you haven't paid yet, agree with binary.bin when to pay $10.00. You pay outside the site, and we can't see payments.", and not "Nothing to do on your side."

#### Scenario: The seller sends
- **WHEN** binary.bin opens the same trade
- **THEN** the banner reads that it is their turn to send, and to agree on payment with the user before sending, naming $10.00

#### Scenario: Objekts and money
- **WHEN** the user owes an objekt and $5.00 for binary.bin's objekt, and has sent nothing
- **THEN** Your turn names the objekt to send, and the line to agree when to pay $5.00 shows under it

#### Scenario: The payee has sent
- **WHEN** both owe objekts, binary.bin is paid the top-up and has sent everything
- **THEN** binary.bin's banner reads Their turn with "Nothing to do on your side." and no payment line

#### Scenario: No money in the trade
- **WHEN** a trade in progress carries no top-up
- **THEN** no payment line shows in any state

#### Scenario: Another state
- **WHEN** a cancel request, a different copy or a stuck objekt decides the banner
- **THEN** no payment line shows, and the exchange still names the top-up

### Requirement: Tone of the next-step card
The next-step card's tone SHALL be indigo for your turn and their turn, amber for a different copy, a stuck objekt or a cancel request, green when completed, red when failed, and grey when cancelled.

#### Scenario: Your turn
- **WHEN** the user opens a trade where it is their turn
- **THEN** the card is indigo

#### Scenario: Cancel request
- **WHEN** the user opens a trade with an open cancel request
- **THEN** the card is amber

### Requirement: Where to send on your turn
On your turn the next-step card SHALL say "Send to", the nickname of the partner's default profile and "in Cosmo", then "or" and the nickname of each of their other linked profiles. When the partner chose a profile to receive at (see Receive at on the trade page), it SHALL name only that one. A transfer to any linked profile SHALL verify the leg. A profile with no nickname SHALL show its shortened address. The card SHALL not offer to copy an address.

#### Scenario: No nickname
- **WHEN** it is the user's turn, and the partner's only linked profile has no nickname
- **THEN** the card names its shortened address, with no button to copy it

#### Scenario: Sent to another linked profile
- **WHEN** binary.bin chose to receive at binary_b, and the user sends the objekt to binary.bin instead
- **THEN** the transfer verifies the leg

### Requirement: Different copies after a trade ends
A different copy that was sent in a trade, and that verified no transfer, SHALL stay on the trade page after the trade ends: its arrival SHALL stay in the Timeline with its serial and transaction hash, for both people, whatever the receiver decided about it. An ended trade offers no decision, deadline or action on it, and its leg SHALL keep reading Not sent.

#### Scenario: Declined copy, then the trade expires
- **WHEN** binary.bin owed the user HyeRin 301Z #1203 and sent #1207, the user declined it, nothing else was sent, and the trade failed after 14 days
- **THEN** both people's Timeline shows #1207 arriving, with its transaction hash, and #1203 reads Not sent

#### Scenario: Cancelled by agreement
- **WHEN** a trade is cancelled by agreement while a different copy waits on a decision
- **THEN** the Timeline shows that copy's arrival with its hash, with no deadline, and the page offers no Accept or Decline

### Requirement: What an ended trade says was sent
The exchange's summary line SHALL read "Nothing was sent" only when no transfer verified and no different copy was sent. When only different copies were sent, it SHALL say so. A failed trade in which no transfer verified SHALL not say that a transfer was verified.

#### Scenario: Only a different copy
- **WHEN** a trade fails after 14 days in which binary.bin sent only #1207 for #1203, and the user declined it
- **THEN** the summary line reads "Only a different copy was sent"

#### Scenario: A different copy, then an objekt leaves
- **WHEN** the user declined #1207, no transfer verified, and an objekt the trade asks for then went to someone else
- **THEN** the status card reads "An objekt went to someone else after a different copy was sent. You can report a problem."

#### Scenario: Nothing at all
- **WHEN** a trade ends with no verified transfer and no different copy
- **THEN** the summary line reads "Nothing was sent"

### Requirement: Report a cancelled money trade
For 14 days after a trade with a top-up is cancelled, for any reason, both parties SHALL be able to use Report a problem from its status card and its actions menu, with the trade attached. While they can, the card SHALL say that anything already paid or sent is to be settled in chat, and until which date a problem can be reported. After that neither SHALL show, and a request to report it with the trade attached SHALL be refused.

#### Scenario: The seller cancels after the buyer paid
- **WHEN** the user was to pay binary.bin $40.00 for SeoAh 203Z #722, and binary.bin cancelled the trade yesterday, on Dec 25
- **THEN** the user's grey card reads "Trade cancelled" with "binary.bin cancelled this trade.", says a problem can be reported until Jan 8, and offers Report a problem beside Make a new offer

#### Scenario: Nothing was sent for 14 days
- **WHEN** a trade with a top-up expires with no verified transfer
- **THEN** both parties' cancelled card offers Report a problem

#### Scenario: The payee's side
- **WHEN** binary.bin, who was to be paid, opens the same cancelled trade
- **THEN** their card and menu offer Report a problem too

#### Scenario: Window over
- **WHEN** the user opens a money trade that was cancelled 15 days ago
- **THEN** neither the card nor the menu offers Report a problem, the card names no report date, and a request to report it with the trade attached is refused

#### Scenario: Reported once already
- **WHEN** the user already reported binary.bin less than 24 hours ago
- **THEN** the report is refused with the usual limit message

### Requirement: Money warning before a cancel
In a trade with a top-up, the dialogs that end it as cancelled, Cancel trade and Accept on a cancel request, SHALL say what to do about money first: the payer, to settle with the payee what they already paid; the payee, to return what they were already paid. Both SHALL name the amount and say that the trade can be reported for 14 days after it is cancelled. The warning SHALL not stop the cancel.

#### Scenario: The payee cancels
- **WHEN** the user is to be paid $40.00 by binary.bin and chooses Cancel trade
- **THEN** the dialog says to return the $40.00 first if binary.bin already paid it, and that the trade can be reported for 14 days, and Cancel trade still works

#### Scenario: The payer accepts a cancel request
- **WHEN** binary.bin, who is to be paid, asked to cancel, and the user presses Accept
- **THEN** the dialog tells the user to settle the $40.00 with binary.bin first if they already paid it

#### Scenario: No money
- **WHEN** a trade with no top-up is cancelled
- **THEN** both dialogs read as before

### Requirement: Fault in a failed money trade
This narrows Feedback, Reputation and Next-step states. When a trade with a top-up fails and only the payee still owed a transfer, neither party SHALL be at fault: the trade SHALL count toward nobody's unfinished trades, and both parties SHALL be able to rate the other for 14 days after it ended. Neither rating control SHALL say that the other didn't send their part. When only the payer still owed a transfer, or both did, those requirements apply unchanged.

#### Scenario: The buyer never paid
- **WHEN** the user sold 6 objekts to binary.bin for $60.00, sent 4, was never paid and stopped, and the trade fails after 14 days
- **THEN** neither unfinished count changes, and both trade pages offer "Rate your trade with …" and Report a problem

#### Scenario: The seller was paid and stopped
- **WHEN** binary.bin paid the $60.00, and the user still sent only 4 of the 6 objekts
- **THEN** the same happens, since the site can't tell the two apart: binary.bin can rate the user Negative and report the trade

#### Scenario: The payer owes objekts
- **WHEN** the user owes binary.bin an objekt and $5.00, binary.bin has sent everything, and the trade fails because the user never sent the objekt
- **THEN** the user's unfinished count goes up by one, and only binary.bin can rate

#### Scenario: Both still owed
- **WHEN** a trade with a top-up fails while both parties still owed a transfer
- **THEN** neither unfinished count changes, and neither page offers rating controls

#### Scenario: No money
- **WHEN** a trade with no top-up fails because binary.bin never sent their part
- **THEN** binary.bin's unfinished count goes up by one, and only the user can rate

#### Scenario: Rating from Messages
- **WHEN** a sale failed with only the payee owing, and its seller opens the conversation without having rated
- **THEN** the conversation offers to rate the trade, as it does for a trade the user can rate

### Requirement: The partner can't trade
This narrows Next-step banner, Next-step states, Tone of the next-step card and Where to send on your turn. While a trade is in progress, the viewer's step is Your turn, and the partner is under an active ban or trade block, is the one who sends first (see Who sends first) and still owes an objekt, the banner SHALL NOT tell the viewer to send. It SHALL say that the partner's account can't trade right now, and SHALL NOT name the sanction, its reason or its end. Once everything the partner gives has verified, or the sanction ends, the banner SHALL show Your turn as usual.

#### Scenario: Trade blocked partner
- **WHEN** binary.bin is trade blocked, both still owe, and the user owes SeoAh 203Z #722
- **THEN** the indigo card has the chip "In progress · they send first", the title "Let binary.bin send first", and the body "Their account can't trade right now. Send only after theirs is verified.", still shows "Send to binary.bin in Cosmo", and offers Cancel trade while the user can cancel

#### Scenario: Banned partner, nothing verified
- **WHEN** binary.bin is banned, both still owe, and no leg has verified
- **THEN** the amber card has the chip "In progress · don't send", the title "Don't send to binary.bin", and the body "Their account can't trade right now. You can cancel this trade.", offers Cancel trade, and shows no "Send to"

#### Scenario: Banned partner, something verified
- **WHEN** binary.bin is banned, one of the user's two objekts has verified, and binary.bin still owes theirs
- **THEN** the body reads "Their account can't trade right now. If their part doesn't arrive, the trade ends by itself on Jan 9.", and the card offers no Cancel trade

#### Scenario: Partner has sent everything
- **WHEN** binary.bin is banned or trade blocked, everything they give has verified, and the user still owes an objekt in a trade with no top-up
- **THEN** the banner reads "Your turn: send …" as for any partner

#### Scenario: Banned partner still sends
- **WHEN** a banned binary.bin sends the objekt they owe in Cosmo
- **THEN** its leg verifies as usual, and the user's banner turns to Your turn

#### Scenario: The viewer's objekt left their wallet
- **WHEN** binary.bin is banned or trade blocked, both still owe, and the user's SeoAh 203Z #722 has left their wallet
- **THEN** the note under the body reads "Your SeoAh 203Z #722 left your wallet. Bring it back by Jan 2, 01:16, or the trade ends.", with no word about sending it

#### Scenario: Both are trade blocked
- **WHEN** both parties are trade blocked and still owe, and the user has more unfinished trades
- **THEN** the user's banner reads "Your turn: send …", as for any party who sends first, and binary.bin's reads "Let {user} send first"

#### Scenario: Another step comes first
- **WHEN** binary.bin is banned, and a cancel request is open or a different copy waits on the user
- **THEN** the banner shows that step, as for any partner

#### Scenario: Only a block between the two
- **WHEN** the user blocked binary.bin, who is under no sanction
- **THEN** the banner is unchanged

### Requirement: The exchange with a banned partner
This narrows You give and You get and Show what needs you. While both parties give and the partner is banned and still owes an objekt, the objekts the viewer could send SHALL group under "Don't send these" in place of "Send these", each with the Waiting mark, SHALL NOT count under the exchange's Needs you filter, and SHALL NOT be counted by the status card's "Show the N that need you".

#### Scenario: Two objekts owed
- **WHEN** the banner reads "Don't send to binary.bin" and the user owes two objekts
- **THEN** You give shows both under one "Don't send these" group, You get reads "Waiting for them", and the card offers no "Show the 2 that need you"

#### Scenario: Selected objekt
- **WHEN** the user picks one of those two
- **THEN** its line on what happens next reads "Their account can't trade right now.", not that they should send it; when the objekt has also left the user's wallet, that warning comes first and the line follows it

#### Scenario: A copy to decide first
- **WHEN** a different copy from the banned binary.bin waits on the user, who also owes two objekts
- **THEN** the banner shows the decision, "Decide on these" counts under Needs you, and the two objekts stay under "Don't send these"

#### Scenario: Trade blocked partner
- **WHEN** the banner reads "Let binary.bin send first"
- **THEN** You give keeps Send these and You get reads "Waiting for them", as for any partner who sends first

### Requirement: Payment with a banned partner
This narrows Payment line on the next step. With a banned partner, no line SHALL tell the viewer to agree on payment. A viewer who pays SHALL be told, on Your turn and Their turn, not to pay if they haven't yet. A viewer who is paid SHALL see no payment line while the partner owes an objekt; when the partner owes none, Your turn SHALL say that the account can't trade right now, and to send only if the money has already come. A trade block changes no payment line.

#### Scenario: Buying from a banned account
- **WHEN** the user bought an objekt for $10.00 from binary.bin, who was then banned and has not sent it
- **THEN** the banner reads "Waiting for binary.bin to send their part", then "If you haven't paid $10.00 yet, don't. You pay outside the site, and we can't see payments."

#### Scenario: Selling to a banned account
- **WHEN** the user sold SeoAh 203Z #722 for $10.00 to binary.bin, who was then banned
- **THEN** the title stays "Your turn: send SeoAh 203Z #722 to binary.bin", and the payment line reads "binary.bin's account can't trade right now. Send only if they have already paid you $10.00. We can't see payments."

#### Scenario: Buying from a trade blocked account
- **WHEN** binary.bin is trade blocked instead
- **THEN** the line to agree when to pay $10.00 shows as usual

### Requirement: Reminders while a party can't trade
This narrows Stalled trades. The 72-hour reminder SHALL NOT go to a banned party, nor to a party whose partner is banned and either still owes an objekt or pays the top-up. It SHALL be held as while it is nobody's turn. A trade blocked party SHALL be reminded as any party who sends first.

#### Scenario: Trade blocked partner
- **WHEN** 72 hours pass after accept, both still owe, and binary.bin is trade blocked
- **THEN** binary.bin gets the reminder, and the user gets none

#### Scenario: Banned partner
- **WHEN** 72 hours pass after accept, both still owe, and binary.bin is banned
- **THEN** nobody is reminded

#### Scenario: Banned partner has sent
- **WHEN** 72 hours pass after accept in a trade with no top-up, binary.bin is banned and has sent everything, and the user still owes an objekt they can send
- **THEN** the user gets the reminder

#### Scenario: Sold to a banned account
- **WHEN** 72 hours pass after accept, and the user has not sent an objekt they sold for money to binary.bin, who is banned
- **THEN** nobody is reminded

#### Scenario: Ban lifted
- **WHEN** the ban ends while the reminder is held and both still owe
- **THEN** the party suggested to send first gets it

### Requirement: Which want a received objekt lowers
As an exception to Received objekts leave want lists, a copy received SHALL lower only a want it fits (see `web-want-versions` Every match follows the version): on each list the want of its exact version first, else the want of Any. A want of the other version SHALL stay. The copy that arrived SHALL decide, not the one the trade asked for. A copy too new to be marked SHALL lower only a want of Any.

#### Scenario: One of two versions
- **WHEN** "binary hunt" (switch on) wants JiWoo 107Z once as Original and twice as RS, and a leg sending the user the reprint #1270 is verified
- **THEN** it wants one Original and one RS

#### Scenario: The other version
- **WHEN** "binary hunt" wants JiWoo 107Z only as Original, and the reprint #1270 is delivered
- **THEN** "binary hunt" is unchanged

#### Scenario: A different copy accepted
- **WHEN** the trade asked for the original #12, the reprint #1270 was sent instead, and the user accepts it
- **THEN** a want of RS goes down by one, and a want of Original stays

#### Scenario: Too new to be marked
- **WHEN** the copy received is too new to be marked
- **THEN** a want of Any goes down by one, and a want of Original or RS stays

### Requirement: The version still on a want list
Still on a want list SHALL list only a want that fits the copy received. Its line SHALL name the version when the want asks for one, and the count SHALL be that version's. As an exception to that requirement, Remove SHALL take off that want alone, and leave a want of the other version. Remove what I get in trades SHALL lower as Which want a received objekt lowers says.

#### Scenario: The other version wanted
- **WHEN** the user received the reprint JiWoo 107Z #1270, and "keepers", whose switch is off, wants it only as Original
- **THEN** You get shows no line for it

#### Scenario: Remove one version
- **WHEN** "keepers" wants 1 Original and 2 RS of it, and the user activates Remove all 2 on the line that names RS
- **THEN** the RS leaves "keepers" and the Original stays

#### Scenario: Any
- **WHEN** "keepers" wants it as Any
- **THEN** the line reads as it does today

### Requirement: Stuck legs
When a specific objekt becomes non-transferable in an in-progress trade where something was already sent, both parties SHALL be notified once that it can't be sent right now. The trade SHALL stay in progress. While the objekt stays non-transferable, its leg is **stuck**: the trade page SHALL say so on that leg's card for both parties, and in the next-step banner (see Next-step states). If the objekt becomes transferable again, its leg SHALL stop being stuck.

#### Scenario: Transferable again
- **WHEN** the objekt of a stuck leg becomes transferable again
- **THEN** the leg's card and the banner stop saying that it can't be sent

### Requirement: A stuck leg is still owed
A stuck leg SHALL still be owed: if the trade fails, it SHALL count toward its giver's unfinished trades, since the owner can make an objekt non-transferable themselves by gridding it.

#### Scenario: Fails while stuck
- **WHEN** binary.bin delivered everything, the user's last leg is stuck, and the trade fails
- **THEN** the trade counts toward the user's unfinished trades

### Requirement: A way out when an objekt can't be sent
While the banner shows Stuck (see Next-step states) and the viewer may ask to cancel (see Ask to cancel), the card SHALL offer Ask to cancel, which opens the same dialog as the menu's. Until the viewer may ask again after a decline, only the menu SHALL show it, with the time it opens. While every objekt the viewer still owes is stuck, You get SHALL not read "After you send": it reads "Waiting for them" while the partner still owes an objekt.

#### Scenario: Ask from the card
- **WHEN** binary.bin's leg verified, and the only objekt the user owes reads as non-transferable
- **THEN** the card says the objekt can't be sent right now and offers Ask to cancel, and confirming it opens the request

#### Scenario: Declined an hour ago
- **WHEN** binary.bin declined the user's request an hour ago, and the objekt still can't be sent
- **THEN** the card offers no Ask to cancel, and the menu shows it disabled with the time it opens again

#### Scenario: Both still owe
- **WHEN** one of binary.bin's two legs verified, and the only objekt the user owes can't be sent
- **THEN** You get reads "Waiting for them"

#### Scenario: One stuck, one to send
- **WHEN** the user owes one objekt that can't be sent and one that can, binary.bin owes one, and binary.bin was not suggested to send first
- **THEN** the card shows Your turn without Ask to cancel, and You get reads "After you send"
