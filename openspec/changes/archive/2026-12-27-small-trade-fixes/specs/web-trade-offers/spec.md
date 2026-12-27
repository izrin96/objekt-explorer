## ADDED Requirements

### Requirement: Sending while an offer is open
When the conversation already holds an open offer and the page is not a counter to it, the offer page SHALL say so above Send, before anything is sent, with View offer leading to the chat that holds it:
- the viewer's own: "You have an open offer to {name}, O-n. Sending this one withdraws it.";
- the partner's: "{name} has an open offer to you, O-n. Sending this one counters it, so you can't accept it any more."

The line SHALL only inform: it SHALL not disable Send or ask for a second press, and Send SHALL be described by it to a screen reader. An offer past its expiry SHALL give no line. What sending does stays as Offer lifecycle says.

#### Scenario: Another post of the same person
- **WHEN** the user has O-881 open to rin.trades on "doubles" and opens Make offer on their sale post "spares"
- **THEN** the page reads "You have an open offer to rin.trades, O-881. Sending this one withdraws it.", and Send works

#### Scenario: Their offer not answered yet
- **WHEN** rin.trades sent the user O-882, and the user presses Make offer on their Trade row
- **THEN** the page reads "rin.trades has an open offer to you, O-882. Sending this one counters it, so you can't accept it any more."

#### Scenario: Counter
- **WHEN** the user presses Counter on O-882
- **THEN** no such line shows

#### Scenario: No open offer
- **WHEN** the last offer between them was declined, or has expired
- **THEN** no such line shows

#### Scenario: Straight after sending
- **WHEN** the user sends an offer to rin.trades and opens Make offer on another of their posts at once
- **THEN** the line names the offer just sent

#### Scenario: Leaving to look
- **WHEN** the user has picked objekts and presses View offer
- **THEN** the page asks before the picks are lost, as leaving it does elsewhere (see Leaving the offer page)

### Requirement: Hints on an empty side
An empty side of the offer page SHALL suggest leaving it empty only where the post takes such a deal, by the post's tags (see Tags of the post an offer is on):
- You give SHALL read "Nothing yet. Leave it empty to buy with money alone." on a post tagged WTS, and on a closed post with no want list, which takes money only;
- You get SHALL read "Nothing yet. Leave it empty to sell or give." on a post tagged WTB.

On any other post the side SHALL read "Nothing yet." An offer on no post SHALL keep both longer lines. The hint SHALL not change what can be sent.

#### Scenario: Swaps only
- **WHEN** the user opens an offer on a post tagged WTT alone, open to other offers
- **THEN** both sides read "Nothing yet."

#### Scenario: Sale post
- **WHEN** the user opens an offer on a post tagged WTS
- **THEN** You give suggests buying with money alone, and You get reads "Nothing yet."

#### Scenario: Swap post that would also pay
- **WHEN** the user opens an offer on a post tagged WTT and WTB
- **THEN** You get suggests selling or giving, and You give reads "Nothing yet."

#### Scenario: Another post chosen
- **WHEN** the user picks a WTS post in Offer on, after a WTT one, with both sides empty
- **THEN** You give changes to suggest buying with money alone

#### Scenario: No post
- **WHEN** the offer is on no post
- **THEN** both sides read as they do today, with their longer lines
