# Spec Delta

## ADDED Requirements

### Requirement: What My trades lists under Needs you
Needs you SHALL hold each open offer and each running trade whose state is marked "Needs you" in "Deal line wording" (see `web-chat`), so that it and the Inbox go by one rule. Each offer and trade SHALL have a row of its own, also when one conversation holds several. A running trade SHALL stand in one group only, and SHALL move between Needs you and In progress when its state changes, without a reload.

#### Scenario: A trade to send
- **WHEN** the user has one offer to answer and two running trades, of which T-1042 waits for the user to send 3 objekts and T-1050 waits for the partner
- **THEN** Needs you counts 2 and holds the offer and T-1042, and In progress counts 1 and holds T-1050

#### Scenario: Asked to cancel
- **WHEN** binary.bin asks to cancel T-1050
- **THEN** T-1050 moves from In progress to Needs you

#### Scenario: Can't be sent
- **WHEN** the only objekt the user still owes in T-1042 reads as non-transferable
- **THEN** T-1042 is under In progress, as the Inbox leaves its conversation out of Needs you

#### Scenario: Same people, two trades
- **WHEN** the user owes objekts in two running trades with the same partner
- **THEN** Needs you holds both, while the Inbox lists that conversation once

### Requirement: Order of Needs you
Needs you SHALL list what ends soonest first: an offer by when it expires, a trade by when it would fail.

#### Scenario: Soonest first
- **WHEN** an offer expires in 2 days, T-1042 ends in 1 day and T-1060 ends in 9 days, and all three wait for the user
- **THEN** Needs you lists T-1042, the offer, then T-1060

### Requirement: The chip of a My trades row
The chip of an open offer, of a running trade, and of an ended trade the user can still rate and has not, SHALL read as its row line in "Deal line wording" does without the number, in the tone "Deal tones" gives (see `web-chat`). It SHALL leave out the count of verified objekts, which the ring beside it shows. At 320 px the partner's name and the whole chip SHALL both be readable, with no sideways scroll.

#### Scenario: Your turn
- **WHEN** T-1042 waits for the user to send 3 objekts
- **THEN** its chip reads "Your turn · send 3"

#### Scenario: They send first
- **WHEN** the partner was suggested to send first and hasn't, and the user owes 4 objekts they can send
- **THEN** the trade is under Needs you, and its chip reads "They send first · send 4"

#### Scenario: Waiting for the partner
- **WHEN** the user has sent everything in T-1050, and 3 of its 6 objekts are verified
- **THEN** its chip reads "Waiting for them", beside the ring and "3/6"

#### Scenario: Offer about to expire
- **WHEN** an offer to the user expires in 2 hours 20 minutes
- **THEN** its chip reads "Waiting for you · 3 hours left"

### Requirement: Narrowing History
History SHALL offer All, Trades and Offers above its rows, one picked at a time, All at first. Trades SHALL list ended trades only, and Offers ended offers only, in the same order and with the same paging. The choice SHALL live in the address (`history`), so that going back from a trade keeps it, and SHALL change History alone: the groups above it stay as they are while the rows are read. A choice with no row SHALL say so and offer Show all. While All is picked and there is no history at all, the choice SHALL not show.

#### Scenario: Only trades
- **WHEN** the user has 400 ended offers and 150 ended trades, and picks Trades
- **THEN** the address carries `history=trades`, and History lists the ended trades alone, newest first, loading more as the user scrolls

#### Scenario: Back from a trade
- **WHEN** the user picks Trades, opens one and goes back
- **THEN** Trades is still picked

#### Scenario: None of that kind
- **WHEN** the user has ended offers and no ended trade, and picks Trades
- **THEN** History says "No ended trades" and offers Show all

#### Scenario: Unknown value
- **WHEN** the user opens `/trade/mine?history=zzz`
- **THEN** All is picked

### Requirement: Trades to rate in History
An ended trade the user can still rate and has not SHALL say so on its chip in History: "Completed · rate them", or "Failed · rate them". It SHALL stay in its place in History. Once the user has rated it, or the time to rate is over, its chip SHALL read its status alone.

#### Scenario: Completed yesterday
- **WHEN** T-1042 completed yesterday and the user has not rated binary.bin
- **THEN** its row in History reads "Completed · rate them"

#### Scenario: Rated
- **WHEN** the user rates binary.bin and goes back to My trades
- **THEN** the row reads "Completed"

#### Scenario: Too late
- **WHEN** T-1042 completed 15 days ago and was never rated
- **THEN** the row reads "Completed"

#### Scenario: Failed, and the user never sent
- **WHEN** a trade failed because the user never sent their part
- **THEN** its row reads "Failed"

## MODIFIED Requirements

### Requirement: My trades
`/trade/mine` SHALL list the signed-in user's offers and trades in four groups:
- **Needs you**: the open offers and running trades that wait for the user (see What My trades lists under Needs you);
- **Waiting for them**: open offers the user sent;
- **In progress**: the other trades that have not ended;
- **History**: ended offers and trades, newest first, loading more as the user scrolls.

Each row SHALL show the partner, the O or T number, a summary of both sides and its status. The summary names what the user gets, then what they give, each side behind the mark an offer card's side carries, in for You get and out for You give; assistive technology SHALL be told "You get" and "You give" in the marks' place. From the `sm` breakpoint up both sides SHALL share one line; below it each side SHALL have a line of its own, You get above You give. A side SHALL name a top-up's amount before its objekts. Where there is no room, a side's objekt names SHALL be cut short at the end; an amount and "Nothing" SHALL always show whole. It links to the conversation, or to the trade page for a trade. The status chip of an offer or trade that ended SHALL be green for a completed trade and red for a cancelled, failed or expired offer or trade, and neutral otherwise; an open one's, and a trade's that can still be rated, is in The chip of a My trades row. An in-progress trade's row SHALL also show a small ring filled to its share of verified transfers, with "n/m" beside it.

`/trade/mine/$tradeId` SHALL show a trade to its two parties only:
- a link back to My trades;
- its status, and what happens next (see `web-verified-trades`);
- when it was proposed and accepted, as steps of its progress (see `web-verified-trades`);
- each leg under You give or You get: the objekt and its state;
- Open chat, and an actions menu holding Report a problem and Cancel trade (see `web-verified-trades`).

Anyone else SHALL get the not-found page. A signed-out visitor SHALL be sent to `/login?redirect=` with the page's path.

#### Scenario: Needs you
- **WHEN** rin.trades counters the user's offer
- **THEN** My trades lists O-882 under Needs you, with "Waiting for you"

#### Scenario: Which side is which
- **WHEN** the user gets SeoYeon 204Z and gives HyeRin 301Z in O-882
- **THEN** its row shows the mark for coming in before SeoYeon 204Z and the mark for going out before HyeRin 301Z, and a screen reader reads "You get SeoYeon 204Z You give HyeRin 301Z"

#### Scenario: Two objekts a side on a small phone
- **WHEN** the row is shown at 320 px and each side names two objekts
- **THEN** You get has one line and You give the line under it, each behind its mark and cut at the end only if it is too long

#### Scenario: Money on a side
- **WHEN** the user gives two objekts and 120.00 USD for ten objekts
- **THEN** You give reads "$120.00" and then the two names, and at any width the amount shows whole

#### Scenario: Not a party
- **WHEN** a third account opens `/trade/mine/1042`
- **THEN** the not-found page is shown

#### Scenario: Progress on a row
- **WHEN** the user sent their objekt in a trade of two, it has verified, and the partner has not sent theirs
- **THEN** its row under In progress shows a ring half filled, "1/2" and an indigo "Waiting for them" chip

#### Scenario: Legs by side
- **WHEN** the user opens a trade where they give HyeRin 301Z #1203 and get SeoYeon 204Z #537
- **THEN** HyeRin 301Z #1203 is under You give and SeoYeon 204Z #537 under You get, with no from and to column
