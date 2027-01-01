# Spec Delta

## ADDED Requirements

### Requirement: Each side of an offer card says which way it goes
Each side of a full offer card SHALL carry a mark beside its label that shows whether its objekts come to the viewer or leave them. The label SHALL stay the only thing read to assistive technology. A collapsed offer SHALL carry the same marks, You get first, before each side in its summary and before each side's thumbnails, and SHALL name both sides to assistive technology in text, since its pictures carry no label. Its summary SHALL stay on one line at 320 px. A side SHALL name a top-up's amount before its objekts; its objekt names SHALL be cut short where there is no room, and an amount and "Nothing" SHALL always show whole.

#### Scenario: Before Accept
- **WHEN** rin.trades, whose post shows what they have on the left, opens an offer on it
- **THEN** the left side is labelled "You get" with the mark for coming in, the right side "You give" with the mark for going out, and a line may read what their post asks for these

#### Scenario: Collapsed
- **WHEN** a screen reader user reaches a collapsed offer in which they get 2 and give 1
- **THEN** it reads "You get" before the names of the 2 and "You give" before the name of the 1

## MODIFIED Requirements

### Requirement: Offer cards in the thread
An offer SHALL appear in the thread as an offer card, in order with the other messages. The card shows:
- the O number;
- both sides, labelled from the viewer's side (You get, You give), each with its count of objekts;
- the top-up and the note;
- the current status.

Each side of a full card SHALL show its objekts as thumbnails in a grid, up to twelve: when the side holds more, the first eleven and a twelfth tile reading "+N" for the rest. An any-copy ask for several copies SHALL show its count on its thumbnail ("×3"), counted once in the grid. Each thumbnail SHALL name its objekt and serial to assistive technology and on hover. "+N", or choosing the side's count, SHALL open a sheet listing every objekt of that side as a line with its art, member, collection code and serial; a thumbnail SHALL open the objekt drawer.

The newest offer card is full, unless it was accepted: an accepted offer's card collapses, since its trade carries on at the trade page. Older offer cards in the conversation collapse. A collapsed offer SHALL show, beside its O number, status and summary, small thumbnails of up to three objekts of You get, then up to three of You give, each side behind its mark (see Each side of an offer card says which way it goes) and, when either side holds more than three, behind its count; an empty side shows its mark alone. A card narrower than about 384 px SHALL show one thumbnail a side, each with its count when either side holds more than one, and one narrower than about 320 px SHALL show no thumbnails, so that its status can be read. A status that does not fit beside the O number SHALL take the line under it, and SHALL never be cut short. A status change SHALL update the card in every open tab without a reload. The note gets the same caution line as a message, shown to the recipient only.

The full card SHALL be on the card surface and at most about 460 px wide, aligned to its sender's side. It SHALL have:
- a header row with the title, the O number and the status;
- the two sides next to each other, You get first, with a swap mark between them;
- a footer with the expiry and the actions.

When the card is narrower than about 448 px, as on a phone or beside the conversation list at `md`, the two sides SHALL stack, You get above You give, and the card SHALL take the thread's width. A collapsed offer SHALL use the same width and stay at full text contrast; its thumbnails SHALL not make the page scroll sideways. A card, full or collapsed, SHALL take focus from a script (`tabIndex={-1}`) without joining the tab order, so the deal strip can move focus to it.

#### Scenario: Live status
- **WHEN** the recipient accepts an offer while the sender has the thread open
- **THEN** the sender's card collapses to "Accepted" with the trade's number, and the deal strip offers Open trade

#### Scenario: Wide thread
- **WHEN** a user opens a thread holding an open counter-offer at 1280 px
- **THEN** the card shows You get and You give side by side, You get first, with the expiry and Decline, Counter and Accept in its footer

#### Scenario: Phone
- **WHEN** the same thread is opened at 390 px
- **THEN** You get sits above You give, the card fits the thread's width, and the page does not scroll sideways

#### Scenario: Large offer
- **WHEN** a thread holds an open offer giving 18 objekts for 22
- **THEN** You get shows 11 thumbnails and "+11", You give 11 and "+7", each side labelled with its count, and the card is no taller than an offer of twelve a side

#### Scenario: Every objekt
- **WHEN** the user chooses "+11" on You get
- **THEN** a sheet lists all 22 objekts of You get, each with its serial

#### Scenario: Several copies
- **WHEN** the offer asks for 3 copies of Lynn 301A in any serial
- **THEN** You get shows one Lynn 301A thumbnail marked "×3", and the side's count includes all three

#### Scenario: Collapsed offer
- **WHEN** a thread holds an older countered offer in which the viewer gives SeoYeon 204Z for JiWoo 110A and Kaede 112A
- **THEN** its collapsed line shows the mark for coming in with the JiWoo 110A and Kaede 112A thumbnails, and the mark for going out with the SeoYeon 204Z thumbnail, beside "O-511 Countered"

#### Scenario: Collapsed large offer
- **WHEN** a thread holds an older countered offer in which the viewer gives 16 objekts for 20
- **THEN** its collapsed line shows three thumbnails a side, with 20 beside the mark for coming in and 16 beside the mark for going out

#### Scenario: Collapsed large offer on a small phone
- **WHEN** the same thread is opened at 320 px
- **THEN** the collapsed line shows no thumbnails, its status reads "Countered" in full, and its summary stays on one line

#### Scenario: Collapsed large offer on a phone
- **WHEN** the same thread is opened at 390 px
- **THEN** the collapsed line shows one thumbnail a side with 20 and 16 beside their marks, inside the card

#### Scenario: Accepted newest offer
- **WHEN** the newest offer in a thread is O-259, accepted as T-89
- **THEN** O-259 shows as a collapsed line that opens to the full card, and the strip names T-89

#### Scenario: Accepted offer while another trade waits on you
- **WHEN** the newest offer in izrin96's thread with haneul_07 is O-266, accepted as T-90 and waiting on haneul_07, and the older T-87 waits on izrin96 to send 1
- **THEN** the strip names T-87, and O-266 still shows as a collapsed "Accepted" line that opens to the full card

### Requirement: Card labels in normal case
A post card's strip labels SHALL be written in normal case, as Browse writes them: "Have 24", "Want 12", "Sale 9". Where this spec writes HAVE, WANT or SALE, it names such a label and not its letters. An offer card's side labels SHALL be written the same way: "You get · 2", "You give · 3".

#### Scenario: A swap post in chat
- **WHEN** a conversation shows a card of a post with 24 copies on its have list and 12 on its want list
- **THEN** its strips are labelled "Have 24" and "Want 12"

#### Scenario: An offer in chat
- **WHEN** a conversation shows a full offer card in which the viewer gives 3 objekts and gets 2
- **THEN** its sides are labelled "You get · 2" and "You give · 3", in that order
