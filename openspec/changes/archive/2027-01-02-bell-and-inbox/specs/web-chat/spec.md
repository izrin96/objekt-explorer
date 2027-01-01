## MODIFIED Requirements

### Requirement: Inbox, Requests and Archived
`/messages` SHALL list the signed-in user's conversations under Inbox, Requests and Archived, newest activity first. Each row SHALL show:
- the other account, headed by its default profile (see `web-cosmo-link`), else by its display name;
- the latest message, a description of its card, or "Message unsent" when it was unsent. An offer with no text reads as:
  - "Sent an offer" while it is open and the row's deal line gives its number;
  - "Sent offer O-n" while it is open and the deal line names another deal or there is none;
  - its number and how it ended ("O-n · Declined", with the status words of the offer's card) once it is no longer open, whoever sent it;
- its time;
- an unread mark;
- a muted mark when muted.

**Search.** Above the list, a search field SHALL filter the box being shown. On an empty Requests or Archived box with no query, the field SHALL be hidden while it is not in use. A conversation matches when the query appears, ignoring case, in:
- the other account's shown name or the Cosmo nickname of any of its linked addresses;
- the collection of any objekt card sent in the conversation and not unsent. "SeoYeon 204Z" and "seoyeon-204z" both match SeoYeon 204Z.

Message text SHALL never be searched. The query SHALL live in the URL (`q`), apply on the server, and keep the box's order and paging. Clearing the field SHALL show the whole box again and return focus to the field. With no match, the list SHALL say nothing matches the query and offer to clear it. The result SHALL be announced to assistive technology (the number of matches, or that nothing matches), and the previous results SHALL stay on screen until the new ones arrive. A conversation list request without a query SHALL behave as it does today.

Archiving SHALL move a conversation to Archived until a new message arrives or the user restores it. Restoring a declined request SHALL return it to Requests, and the action SHALL be labelled for where it goes. Archive, Decline, Accept and restore SHALL each confirm with a short notice; Archive and Decline SHALL offer Undo. After a row leaves the list, focus SHALL move to the next row, or to the list when none is left.

When the Inbox is empty and requests are waiting, the empty state SHALL say how many requests are waiting and link to Requests. A signed-out visitor SHALL be sent to `/login?redirect=/messages`.

#### Scenario: Archive and new message
- **WHEN** the user archives a conversation and the other side sends a message
- **THEN** the conversation returns to the Inbox, unread

#### Scenario: Latest message unsent
- **WHEN** the latest message of a conversation is unsent
- **THEN** its row shows "Message unsent"

#### Scenario: Search by name
- **WHEN** the user types "rin" in the Inbox search
- **THEN** the URL carries `q=rin`, and only conversations whose other account's name or nickname contains "rin" are listed, newest first

#### Scenario: Search by objekt
- **WHEN** the user searches "seoyeon 204z", and a conversation holds a SeoYeon 204Z card
- **THEN** that conversation is listed, even though its other account's name doesn't match

#### Scenario: Not message text
- **WHEN** a conversation's only mention of "wise" is in a message's text
- **THEN** searching "wise" doesn't list it

#### Scenario: Nothing matches
- **WHEN** a search matches no conversation in Archived
- **THEN** the list says nothing matches and offers to clear the search, and a screen reader announces it

#### Scenario: Restore a declined request
- **WHEN** kaede.k opens the menu of a request she declined, in Archived
- **THEN** it offers "Move to Requests", and using it puts the conversation back under Requests

#### Scenario: Undo decline
- **WHEN** kaede.k declines a request by mistake
- **THEN** a notice says it moved to Archived and offers Undo, which returns it to Requests

#### Scenario: Requests waiting
- **WHEN** a user whose only conversations are 2 requests opens the Inbox
- **THEN** the empty state says 2 requests are waiting and links to Requests

#### Scenario: Open offer
- **WHEN** the latest message is the user's open offer O-25628, and the deal line reads "O-25628 · Waiting for them"
- **THEN** the row reads "You: Sent an offer" above it

#### Scenario: Ended offer
- **WHEN** the latest message is offer O-25934, which was withdrawn
- **THEN** the row reads "O-25934 · Withdrawn", in Archived too

#### Scenario: Another deal is more urgent
- **WHEN** the latest message is dalgom's open offer O-270, and the deal line reads "T-88 · Your turn · send 2"
- **THEN** the row reads "Sent offer O-270" above it

### Requirement: Deal line wording
The row's deal line SHALL read as the table in "Wording by state" gives it, which is the source of truth for the row. A running trade's state SHALL be the first that holds in the order the trade page's `stepKind` uses. A countered offer's line SHALL follow the newest offer, the counter. N is the objekts the viewer can send now; v of t is the verified objekts of all. An open offer with less than 24 hours left SHALL add the time left after its words, in whole hours rounded up.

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

#### Scenario: Ends soon
- **WHEN** dalgom's offer O-261 to izrin96 expires in 2 hours 20 minutes
- **THEN** izrin96's row reads "O-261 · Waiting for you · 3 hours left", and dalgom's "O-261 · Waiting for them · 3 hours left"

#### Scenario: Days left
- **WHEN** O-261 expires in 5 days
- **THEN** izrin96's row reads "O-261 · Waiting for you"

### Requirement: Deal line layout
While a deal exists, the deal line SHALL take the place of the row's context line (the objekt or post thumbnail line); without one, the context line stays. The deal line SHALL be one line that never wraps. Out of room, its words SHALL truncate with an ellipsis, and the O or T number and the trailing count or time ("send 4", "3 of 6", "3 hours left") SHALL stay whole.

#### Scenario: Deal replaces the context line
- **WHEN** sullin's conversation holds a SeoAh 203Z card and then an open offer O-264 from sullin
- **THEN** the row shows "O-264 · Waiting for you" where the SeoAh 203Z thumbnail line was, and shows the thumbnail line again once the offer is declined

#### Scenario: Narrow row
- **WHEN** a row at 320 px has room for only part of "T-87 · Waiting for them · 3 of 6"
- **THEN** it reads "T-87 · Waiting for… · 3 of 6" on one line

### Requirement: Deal strip layout
The strip's line SHALL truncate as the row's deal line does, keeping the number and "v of t" whole. Below `md` the strip SHALL be one line, without its second line and without "v of t", and keep its action as a labelled button; the strip is never a link as a whole. It SHALL stay one line and in view under the header while the message box has focus and the on-screen keyboard is open.

Below `md`, a trade in the Don't send, They send first, Your turn, Their turn or Stuck state SHALL read the Inbox row's short words in place of the "Strip by state" table's words: "Don't send", "They send first", "Your turn", "Waiting for them" and "Can't be sent", so whose turn it is is not cut off; these SHALL fit whole from 360 px. An open offer with less than 24 hours left SHALL read the time left in place of its words there, since the action already says whether to review or view it; that SHALL fit whole from 360 px. Every other state SHALL read the table's words, and from `md` up every state SHALL read as the table gives it, "v of t" included.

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

#### Scenario: Phone, offer ends soon
- **WHEN** izrin96 opens the thread for dalgom's offer O-26999 at 360 px with 3 hours left
- **THEN** the strip reads "O-26999 · 3 hours left" in full, with "Review offer"
