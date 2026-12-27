# Spec Delta

## MODIFIED Requirements

### Requirement: Deal line wording
The row's deal line SHALL read as the table in "Wording by state" gives it, which is the source of truth for the row. A running trade's state SHALL be the first that holds in the order the trade page's `stepKind` uses. A countered offer's line SHALL follow the newest offer, the counter. N is the objekts the viewer can send now; v of t is the verified objekts of all.

#### Scenario: Wording by state
- **WHEN** the row's deal is in one of these states
- **THEN** the row reads its line, and the conversation is under Needs you where marked

| State | When | Row line | Needs you |
| --- | --- | --- | --- |
| Offer to you | open, not expired, sent to the viewer | O-n · Waiting for you | yes |
| Offer from you | open, not expired, sent by the viewer | O-n · Waiting for them | no |
| Asked to cancel | the partner asked to cancel and the viewer has not answered | T-n · They asked to cancel | yes |
| You asked to cancel | the viewer asked to cancel and the partner has not answered | T-n · Waiting for them to answer | no |
| You decide | the partner sent a different copy the viewer has not answered | T-n · Different copy to decide | yes |
| Don't send | as They send first, and the partner is banned (see The partner can't trade in `web-verified-trades`) | T-n · Don't send · v of t | yes |
| They send first | as Your turn, and the partner goes first (see Who sends first in `web-verified-trades`) | T-n · They send first · send N | yes |
| Your turn | the viewer owes objekts they can send | T-n · Your turn · send N | yes |
| Their turn | the viewer owes nothing more | T-n · Waiting for them · v of t | no |
| Stuck | what the viewer still owes can't be transferred | T-n · Can't be sent · v of t | no |
| They decide | the viewer sent a different copy the partner has not answered | T-n · Waiting for them to decide | no |
| Completed, to rate | completed; the viewer can rate and has not | T-n · Completed · rate them | no |
| Failed, to rate | failed; the viewer can rate and has not | T-n · Failed · rate them | no |

#### Scenario: Offer received
- **WHEN** dalgom sends izrin96 offer O-261
- **THEN** izrin96's row for dalgom reads "O-261 · Waiting for you", and dalgom's row for izrin96 reads "O-261 · Waiting for them"

#### Scenario: Countered
- **WHEN** izrin96 counters O-261 with O-262
- **THEN** both rows follow O-262: izrin96's reads "Waiting for them", dalgom's "Waiting for you"

#### Scenario: Waiting on the partner
- **WHEN** izrin96 sent all 4 objekts of T-87 and 3 of its 6 objekts are verified
- **THEN** izrin96's row reads "T-87 · Waiting for them · 3 of 6"

#### Scenario: Different copy
- **WHEN** the partner sent #1210 in place of the #1207 izrin96 is owed, and izrin96 has not answered
- **THEN** izrin96's row reads "Different copy to decide", even if izrin96 also owes objekts

#### Scenario: Asked to cancel
- **WHEN** dalgom asked to cancel T-87, and izrin96 also owes objekts
- **THEN** izrin96's row reads "T-87 · They asked to cancel", the conversation is under Needs you, and dalgom's row reads "T-87 · Waiting for them to answer"

#### Scenario: They send first
- **WHEN** both sides of T-89 give, neither has sent, haneul_07 was suggested to send first, and izrin96 owes 4 objekts they can send
- **THEN** izrin96's row reads "T-89 · They send first · send 4", the conversation is under Needs you, and haneul_07's row reads "T-89 · Your turn · send 4"

#### Scenario: Don't send
- **WHEN** haneul_07 is banned while both sides of T-89 still owe, izrin96 owes 4 objekts they can send, and 0 of 8 are verified
- **THEN** izrin96's row reads "T-89 · Don't send · 0 of 8", and the conversation stays under Needs you

#### Scenario: They sent, now your turn
- **WHEN** haneul_07 was suggested first and everything they give has verified
- **THEN** izrin96's row reads "T-89 · Your turn · send 4"

#### Scenario: Stuck
- **WHEN** the only objekt izrin96 still owes in T-91 reads as non-transferable, and 2 of 6 are verified
- **THEN** izrin96's row reads "T-91 · Can't be sent · 2 of 6", and the conversation is not under Needs you

#### Scenario: To rate
- **WHEN** T-84 completed yesterday and yerinnie has not rated it
- **THEN** yerinnie's row reads "T-84 · Completed · rate them"

#### Scenario: Failed, to rate
- **WHEN** T-85 failed because kaede.moon never sent, and izrin96 can still rate it
- **THEN** izrin96's row reads "T-85 · Failed · rate them"

### Requirement: Deal tones
The row's deal line and the thread's deal strip SHALL take each state's tone from the table in "Tone by state". It reuses the trade page's step tones (`STEP_TONE` in `lib/tone.ts`, which `next-step-banner.tsx` reads) for every trade state but Failed, which is warning here, not destructive, because the line asks for a rating rather than reporting a loss. A muted row overrides the tone with neutral.

#### Scenario: Tone by state
- **WHEN** the deal is in one of these states
- **THEN** its dot and words take the tone beside it

| State | Tone | Trade page kind |
| --- | --- | --- |
| Offer to you | warning | (offer) |
| Offer from you | neutral | (offer) |
| You decide | warning | `youDecide` |
| Don't send | warning | `yourTurn`, toned warning there too |
| Your turn | progress | `yourTurn` |
| Their turn | progress | `theirTurn` |
| Stuck | warning | `stuck` |
| They decide | warning | `theyDecide` |
| Completed, to rate | success | `completed` |
| Failed, to rate | warning | `failed` (destructive there) |

#### Scenario: Stuck in warning
- **WHEN** izrin96's row reads "T-91 · Can't be sent · 2 of 6"
- **THEN** its dot and words are in the warning tone, as the trade page's stuck card is

#### Scenario: Waiting on the partner in progress
- **WHEN** izrin96's row reads "T-87 · Waiting for them · 3 of 6"
- **THEN** it is in the progress tone, as the trade page's their-turn card is, while an offer's "Waiting for them" is neutral

### Requirement: Deal strip in the thread
Under its header, the thread SHALL show one strip for the conversation's deal: a tone dot, a line, an optional second line and one action, worded as the table in "Strip by state" gives it, which is the source of truth for the strip; it MAY word a state differently from the row. It reuses the trade page's strings (`offer_status_waiting_*`, `offer_chip_*`, `offer_trade_step_progress` for "v of t", `offer_next_their_turn`). For one objekt the send line reads "Send 1 objekt to {name} in Cosmo".

#### Scenario: Strip by state
- **WHEN** the deal is in one of these states
- **THEN** the strip shows the line, second line and action beside it

| State | Line | Second line | Action |
| --- | --- | --- | --- |
| Offer to you | O-n · Waiting for you | {name} sent an offer. It expires in {time}. | Review offer |
| Offer from you | O-n · Waiting for them | It expires in {time}. | View offer |
| You decide | T-n · In progress · you decide · v of t | none | Open trade |
| Don't send | T-n · In progress · don't send · v of t | {name}'s account can't trade right now | Open trade |
| They send first | T-n · In progress · they send first · v of t | {name} sends first, then you send N objekts | Open trade |
| Your turn | T-n · In progress · your turn · v of t | Send N objekts to {name} in Cosmo | Open trade |
| Their turn | T-n · In progress · their turn · v of t | Waiting for {name} to send their part | Open trade |
| Stuck | T-n · In progress · can't send · v of t | none | Open trade |
| They decide | T-n · In progress · they decide · v of t | none | Open trade |
| Completed, to rate | T-n · Completed | Rate {name} by {date} | Rate |
| Failed, to rate | T-n · Failed | Rate {name} by {date} | Rate |
| Never an offer | No offer between you yet | none | Make offer |
| No open offer | No open offer | none | Make offer |

#### Scenario: Your turn
- **WHEN** izrin96 opens the thread with haneul_07 while T-89 waits on izrin96 to send 4, and 2 of 8 are verified
- **THEN** the strip reads "T-89 · In progress · your turn · 2 of 8", "Send 4 objekts to haneul_07 in Cosmo", and Open trade leads to `/trade/mine/89`

#### Scenario: They send first
- **WHEN** izrin96 opens the thread with haneul_07 at 1280 px while haneul_07 goes first in T-89, izrin96 owes 4 objekts, and 0 of 8 are verified
- **THEN** the strip reads "T-89 · In progress · they send first · 0 of 8", then "haneul_07 sends first, then you send 4 objekts", with Open trade

#### Scenario: Don't send
- **WHEN** izrin96 opens the thread with haneul_07 at 1280 px after haneul_07 was banned, while both sides of T-89 still owe and 0 of 8 are verified
- **THEN** the strip reads "T-89 · In progress · don't send · 0 of 8" in the warning tone, then "haneul_07's account can't trade right now", with Open trade

#### Scenario: Stuck
- **WHEN** izrin96 opens the thread for T-91, whose objekt izrin96 owes can't be transferred, with 2 of 6 verified
- **THEN** the strip reads "T-91 · In progress · can't send · 2 of 6" in the warning tone, with Open trade

#### Scenario: Failed, to rate
- **WHEN** izrin96 opens the thread for T-85, which failed and can be rated until Oct 30
- **THEN** the strip reads "T-85 · Failed" in the warning tone and "Rate kaede.moon by Oct 30", and Rate leads to `/trade/mine/85`

#### Scenario: Stays in view
- **WHEN** izrin96 scrolls up through older messages
- **THEN** the strip stays under the header

#### Scenario: Live
- **WHEN** haneul_07 accepts O-259 while izrin96 has the thread open
- **THEN** the strip changes from the offer to T-89 without a reload

### Requirement: Deal strip layout
The strip's line SHALL truncate as the row's deal line does, keeping the number and "v of t" whole. Below `md` the strip SHALL be one line, without its second line and without "v of t", and keep its action as a labelled button; the strip is never a link as a whole. It SHALL stay one line and in view under the header while the message box has focus and the on-screen keyboard is open.

Below `md`, a trade in the Don't send, They send first, Your turn, Their turn or Stuck state SHALL read the Inbox row's short words in place of the "Strip by state" table's words: "Don't send", "They send first", "Your turn", "Waiting for them" and "Can't be sent", so whose turn it is is not cut off; these SHALL fit whole from 360 px. Every other state SHALL read the table's words, and from `md` up every state SHALL read as the table gives it, "v of t" included.

#### Scenario: Phone
- **WHEN** izrin96 opens the thread with haneul_07 at 390 px and focuses the message box
- **THEN** the strip is one line, "T-89 · Your turn" with an "Open trade" button, and stays under the header above the keyboard

#### Scenario: Narrow phone, their turn
- **WHEN** izrin96 opens the thread for T-89 at 360 px while it waits on haneul_07, with 2 of 8 verified
- **THEN** the strip reads "T-89 · Waiting for them" in full, with "Open trade"

#### Scenario: Narrow phone, they send first
- **WHEN** izrin96 opens the thread for T-89 at 360 px while haneul_07 goes first
- **THEN** the strip reads "T-89 · They send first" in full, with "Open trade"

#### Scenario: Narrow phone, don't send
- **WHEN** izrin96 opens the thread for T-89 at 360 px while haneul_07 is banned and still owes
- **THEN** the strip reads "T-89 · Don't send" in full, with "Open trade"

#### Scenario: Phone, a different copy to decide
- **WHEN** izrin96 opens the thread for a trade where izrin96 must decide on a different copy, at 390 px
- **THEN** the strip reads "T-n · In progress · you decide", truncating if it must

#### Scenario: Desktop keeps the full line
- **WHEN** izrin96 opens the thread with haneul_07 at 1280 px
- **THEN** the strip reads "T-89 · In progress · your turn · 2 of 8", with "Send 4 objekts to haneul_07 in Cosmo" under it
