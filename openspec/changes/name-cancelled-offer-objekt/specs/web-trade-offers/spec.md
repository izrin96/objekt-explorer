# Spec Delta

## ADDED Requirements

### Requirement: Who ended a cancelled offer
The card of an offer cancelled because an objekt in it went SHALL name the person and the objekt, to both people, in place of the general reason:
- traded here: "You traded {objekt}" or "{name} traded {objekt}";
- left the wallet: "{objekt} left your wallet" or "{objekt} left {name}'s wallet";
- not transferable any more: "Your {objekt} can no longer be transferred" or "{name}'s {objekt} can no longer be transferred".

#### Scenario: The sender's objekt was traded
- **WHEN** jinsoul.blue's offer to mina gives Lynn 312Z #301, and jinsoul.blue trades #301 in another offer
- **THEN** mina's card reads "jinsoul.blue traded Lynn 312Z #301", and jinsoul.blue's card reads "You traded Lynn 312Z #301"

#### Scenario: The recipient's own objekt was traded
- **WHEN** jinsoul.blue's offer asks mina for HeeJin 101Z #80, and mina accepts someone else's offer for #80
- **THEN** mina's card reads "You traded HeeJin 101Z #80", and jinsoul.blue's card reads "mina traded HeeJin 101Z #80"

#### Scenario: Left outside an offer
- **WHEN** jinsoul.blue sends #301 to a wallet that is linked to neither of them
- **THEN** mina's card reads "Lynn 312Z #301 left jinsoul.blue's wallet", jinsoul.blue's card reads "Lynn 312Z #301 left your wallet", and neither says it was traded

#### Scenario: Spun
- **WHEN** jinsoul.blue spins #301
- **THEN** both cards read as for any objekt that left the wallet, and neither says that it was sent to someone

#### Scenario: Not transferable
- **WHEN** the offer is cancelled because #301 can no longer be transferred
- **THEN** mina's card reads "jinsoul.blue's Lynn 312Z #301 can no longer be transferred"

### Requirement: Several objekts went
When more than one of a person's objekts ended the offer, the line SHALL name the first in the offer's order and count the rest: "You traded {objekt} and {count} more", "{objekt} and {count} more left your wallet". When objekts of both people went, the card SHALL show one line for each person, the viewer's own first.

#### Scenario: Three of one person's
- **WHEN** mina accepts an offer that takes three objekts jinsoul.blue also asked for, Lynn 312Z #301 the first of them
- **THEN** mina's card reads "You traded Lynn 312Z #301 and 2 more"

#### Scenario: Both people's
- **WHEN** an offer is cancelled because #80 left mina's wallet, and #301 and #302 left jinsoul.blue's
- **THEN** mina's card reads "HeeJin 101Z #80 left your wallet", then "Lynn 312Z #301 and 1 more left jinsoul.blue's wallet"

### Requirement: When the card can't say who
The card SHALL keep the general reason, naming nobody and marking nothing, when the offer was cancelled before objekts were recorded, or when the site can't tell that the objekt left its giver's wallet for one that was linked to neither person at that time. It SHALL never name a person on a guess.

#### Scenario: Cancelled earlier
- **WHEN** a person opens an offer that was cancelled before this was recorded
- **THEN** its card reads "an objekt in it was traded" or "an objekt in it left its wallet", as before

#### Scenario: Profile unlinked
- **WHEN** an offer is cancelled because its giver unlinked the profile that still holds the objekt
- **THEN** the card reads "an objekt in it left its wallet", and names nobody

#### Scenario: Receiver unlinked the profile it was sent to
- **WHEN** jinsoul.blue sent #301 to mina's linked profile before the accept, and mina unlinks that profile
- **THEN** both cards and both bells give the general reason, naming nobody, and #301 is not marked as gone, whether or not it was shown as already sent

#### Scenario: Giver unlinked the profile they moved it to
- **WHEN** jinsoul.blue moves #301 to their second linked profile, then unlinks that profile
- **THEN** the card reads "an objekt in it left its wallet", and names nobody

#### Scenario: Passed on by the receiver
- **WHEN** jinsoul.blue sent #301 to mina before the accept, and mina passes it on to a third person
- **THEN** the card reads "an objekt in it left its wallet", and does not say that it left jinsoul.blue's wallet

### Requirement: Objekts that went are marked
On the card and in the sheet that lists a side, each objekt that ended the offer SHALL be marked as traded, as gone from the wallet or as not transferable, for both people. The mark SHALL not rest on colour alone and SHALL be read with the objekt's name by assistive technology. Only objekts that ended the offer are marked, never one that goes later.

#### Scenario: Two of five
- **WHEN** an offer giving five objekts is cancelled because two of them were traded
- **THEN** both people's cards mark those two and leave the other three as they are

#### Scenario: One goes later
- **WHEN** a third objekt of that cancelled offer is traded the next day
- **THEN** the card still marks two

### Requirement: Fix this offer
The newest offer card of a conversation SHALL hold Fix this offer, for both people, when the offer was cancelled because an objekt in it was traded, left its wallet or can no longer be transferred. Offers cancelled before objekts were recorded are included. Every other card SHALL not hold it. It SHALL open the partner's offer page.

#### Scenario: Both people see it
- **WHEN** O-881 is cancelled because jinsoul.blue traded #301, and it is the newest offer between them
- **THEN** the cards of both jinsoul.blue and mina hold Fix this offer

#### Scenario: A newer offer exists
- **WHEN** either of them has sent another offer since
- **THEN** O-881's card has no Fix this offer

#### Scenario: Cancelled for another reason
- **WHEN** an offer was cancelled because an account in it can't trade or was deleted
- **THEN** its card has no Fix this offer

### Requirement: What a fix opens with
Fix this offer SHALL open the offer page with the cancelled offer's objekts and money, seen from the presser's side, without what can't go any more (see What a fix leaves out). The note and the receiving profile SHALL be filled in only when the presser chose them. The page SHALL be titled as a new offer, and every pick, the money and the note can be changed.

#### Scenario: The sender fixes it
- **WHEN** jinsoul.blue offered #301 and #302 for mina's #80 with a note, traded #301, and presses Fix this offer
- **THEN** the page gives #302, asks for #80 and holds the note

#### Scenario: The recipient fixes it
- **WHEN** mina presses Fix this offer on the same card
- **THEN** the page gives #80, asks for #302, and has an empty note

#### Scenario: A receiving profile was chosen
- **WHEN** jinsoul.blue had chosen to receive at their second profile, and it is still linked
- **THEN** their fix starts with that profile, and neither mina's page nor any response to mina names it

#### Scenario: A set with an objekt they had offered
- **WHEN** the cancelled offer asked for a whole set, one objekt of which the partner had put up in an earlier offer
- **THEN** the page asks for that set as one pick, and it can be sent

#### Scenario: A set they had offered whole
- **WHEN** jinsoul.blue, whose only post is closed and has no Want, offered both objekts of a set on it for #80, mina countered with #81 and #82 for both, #82 was traded, and she fixes the counter
- **THEN** the page asks for both as jinsoul.blue offered them, #81 carries no mark, and the new offer is on no post

#### Scenario: Asked for a whole set
- **WHEN** the cancelled offer asked for a set that is still whole
- **THEN** the page asks for that set as one pick

#### Scenario: Part of a set went
- **WHEN** an objekt of the set the offer asked for was traded
- **THEN** the rest of that set shows as picks that can't be sent, with the reason, and no other set is added

### Requirement: What a fix leaves out
A fix SHALL leave out every specific objekt that can't go when the page opens: its giver no longer holds it and did not send it to the other person, it can't be transferred, or it is in a trade in progress. An objekt that ended the offer and can go again SHALL stay in, while the card keeps its words and mark. A line above both sides SHALL name what was left out. An objekt that goes after the page opened SHALL be refused at Send, as on any offer.

#### Scenario: Another one went since
- **WHEN** O-881 was cancelled over #301, jinsoul.blue then trades #302 too, and mina presses Fix this offer
- **THEN** the page holds neither, and the line names #301 and #302

#### Scenario: Available again
- **WHEN** O-881 was cancelled because jinsoul.blue traded #301, that trade is then cancelled, and mina presses Fix this offer
- **THEN** the page asks for #301 and no line says it was left out, while O-881's card still reads "jinsoul.blue traded Lynn 312Z #301" and marks it

#### Scenario: Gone while the page is open
- **WHEN** #80 is traded after the page opened, and the sender presses Send
- **THEN** the offer is refused naming #80, which is outlined, and the other picks stay

### Requirement: A side a fix leaves empty
A fix SHALL open also when nothing is left on one side or on both. While the presser would give objekts or money and get neither, the empty You get box SHALL read "You get nothing in this offer now. Add a replacement or money." While they would get objekts or money and give neither, the empty You give box SHALL read "You give nothing in this offer now. Add a replacement or money." The text SHALL stand in place of the box's own. See When an empty side was empty before.

#### Scenario: Nothing left to get
- **WHEN** mina gives two objekts for #301, #301 was traded, and mina presses Fix this offer
- **THEN** the You get box reads "You get nothing in this offer now. Add a replacement or money.", no other line repeats it, and Send works

#### Scenario: Nothing left to give
- **WHEN** mina gives #80 for #301, she traded #80 in another offer, and she presses Fix this offer
- **THEN** the You give box reads "You give nothing in this offer now. Add a replacement or money." in place of the hint to buy with money alone, and Send works

#### Scenario: Money covers the side
- **WHEN** that offer also had mina pay 5,000 KRW, or she types an amount to pay
- **THEN** the You give box reads as on any offer

#### Scenario: Replacement added
- **WHEN** she adds an objekt to the empty side
- **THEN** the objekt shows in place of the text

#### Scenario: Nothing left at all
- **WHEN** a one for one offer is fixed after both objekts went
- **THEN** both boxes read as on any offer, and Send is disabled until an objekt is added

#### Scenario: Not a fix
- **WHEN** a new offer or a counter has the same picks
- **THEN** its empty side reads as before

### Requirement: When an empty side was empty before
In a fix, an empty box SHALL say that the presser gets or gives nothing now only when the cancelled offer had objekts or money on that side. Else it SHALL read as on any offer. The text of an empty box SHALL not change what can be sent.

#### Scenario: Asked for a price
- **WHEN** mina's cancelled offer asked for two objekts of a sale post with "Ask for their price" and gave nothing, one of them was traded, and she fixes it
- **THEN** the You give box reads as on any offer

#### Scenario: Paid with money
- **WHEN** that offer had mina pay 6,000 KRW instead, and she clears the amount in the fix
- **THEN** the You give box reads "You give nothing in this offer now. Add a replacement or money."

### Requirement: Hearing that a side is empty
In a fix, when the text of an empty box appears or changes while the page is open, assistive technology SHALL announce it without moving focus.

#### Scenario: Last objekt removed
- **WHEN** a person using a screen reader removes the only objekt under You give in a fix that still asks for one
- **THEN** it reads out "You give nothing in this offer now. Add a replacement or money."

#### Scenario: Amount cleared
- **WHEN** You give is empty and they clear the amount they were to pay
- **THEN** it reads out the same text

### Requirement: Money in a fix
A fix SHALL keep the amount, the currency and who pays as the cancelled offer had them. When it has money and something was left out, a line SHALL say that the money is the same as before and to check the amount. The asking total SHALL show as on any offer. A fix SHALL be a purchase (see You pay on a sale post) only when the presser sent the cancelled offer, gave no objekts in it and was not to be paid. An offer that asked for a price SHALL open asking for one again.

#### Scenario: A swap on a sale post
- **WHEN** mina gave #80 and no money for #301 of a sale post that asks 6,000 KRW, #80 was traded, and she fixes it
- **THEN** the page has the closed top-up and no "You pay", no amount is filled in, and sending it unchanged promises no money

#### Scenario: They were to pay
- **WHEN** jinsoul.blue was to pay 4,000 KRW in that offer
- **THEN** the top-up still holds 4,000 KRW paid by jinsoul.blue

#### Scenario: Given nothing, to be paid
- **WHEN** mina's cancelled offer gave nothing and had jinsoul.blue pay 4,000 KRW, and its fix opens on a sale post
- **THEN** it still has jinsoul.blue pay 4,000 KRW, and no asking total is filled in

#### Scenario: Two of three left to buy
- **WHEN** mina offered 3,000 KRW for three objekts of a sale post, one was traded, and she presses Fix this offer
- **THEN** the page holds 3,000 KRW for the two that are left, asks her to check the amount, and shows the asking total of the two

### Requirement: A fix keeps what they put up
A fix SHALL be allowed to ask, off the partner's lists and posts, for an objekt of the cancelled offer that the partner gave in it, gave in an earlier offer of the same conversation, or has already sent to the asker. Such an objekt SHALL count as one the partner offered in a countered offer does. This SHALL hold only while no newer offer exists in the conversation. Any other ask follows the rules of a new offer.

#### Scenario: Not on any list
- **WHEN** jinsoul.blue's cancelled offer gave #302, which is on none of their lists, and mina fixes it keeping #302 under You get
- **THEN** the offer is sent

#### Scenario: The one who countered fixes it
- **WHEN** jinsoul.blue offered #302 from no list, mina countered keeping it, and mina's counter is cancelled because she traded her own objekt
- **THEN** mina can fix the counter and keep #302

#### Scenario: Never put up by them
- **WHEN** the cancelled offer asked for #80 from mina's list, and mina has since taken #80 off her lists
- **THEN** in jinsoul.blue's fix #80 reads "Not on their lists" and can't be sent

#### Scenario: A request that names someone else's offer
- **WHEN** a request to send names as its cancelled offer one from another conversation, one that ended another way, or one with a newer offer after it
- **THEN** the offer is judged as a new offer, with nothing kept

### Requirement: A fix gives what they asked for
In a fix, an objekt the partner asked for in the cancelled offer or in an earlier offer of the same conversation, or that the presser already sent them while it was open, SHALL be exempt from their "Open to other offers" rule and carry no mark about their Want in the builder, as in a counter. Any other give follows the rules of a new offer. On the sent offer, the recipient's "Not on your wants" label SHALL stay as for any offer that is not a counter.

#### Scenario: Closed post
- **WHEN** jinsoul.blue, whose posts are all closed, asked mina for #80, which is on none of their Wants, and mina fixes that cancelled offer giving #80
- **THEN** #80 carries no mark, and the offer is sent

#### Scenario: Sent, then taken off their Want
- **WHEN** mina had sent #722 early, and jinsoul.blue, whose post is closed, takes it off their Want before mina fixes the offer
- **THEN** #722 carries no mark, and the offer is sent

#### Scenario: Replacement off their Want
- **WHEN** mina gives another objekt that is on none of those Wants in place of the one that went
- **THEN** it is refused as not wanted, as on a new offer

### Requirement: A fix keeps an objekt already sent
A fix SHALL be allowed to keep, from the same giver, a specific objekt that this giver sent to the other party while the cancelled offer was open, as a counter may (see Keeping an objekt that was already sent). The new offer SHALL mark it as sent from the start, with the time of that transfer, and the cancelled offer SHALL no longer mark it. The fix SHALL be refused, with nothing stored, when it keeps such an objekt and another offer is open in the conversation by then.

#### Scenario: Sent before the cancel
- **WHEN** mina offers SeoAh 203Z #722 and Lynn 312Z #301, sends #722, the offer is cancelled because she traded #301, and she fixes it giving #722 and another objekt
- **THEN** the new offer is sent with #722 marked as already sent, and the cancelled offer no longer marks it

#### Scenario: The partner sent it early
- **WHEN** the presser asked for an objekt through a whole collection on the partner's list, the partner sent it early, and the presser counters, replaces or fixes that offer keeping it
- **THEN** the offer is sent with that objekt marked as already sent

#### Scenario: Another offer is open by then
- **WHEN** a fix keeps an objekt already sent, and the partner's own new offer reaches the conversation first
- **THEN** the fix is refused, and nothing is stored

### Requirement: The address of a fix
The offer page's URL SHALL name the cancelled offer a fix starts from, beside the conversation it is addressed to and where to return. It SHALL never carry the presser's picks. Reopening it, from the card or by a reload, SHALL start the fix again from the objekts that can still go at that time.

#### Scenario: Reloaded
- **WHEN** mina presses Fix this offer, adds a replacement and reloads the page
- **THEN** the page opens as Fix this offer opened it, without the replacement

#### Scenario: Reloaded after another objekt went
- **WHEN** #302 is traded between opening the page and reloading it
- **THEN** the reloaded page leaves #302 out and names it

### Requirement: The post of a fix
When the presser sent the cancelled offer on a post, Offer on SHALL open on the post that offer was on. When that post has closed to other offers, is off Trade or is gone, the rules of a new offer SHALL apply as they stand now: Offer on opens as Where Offer on opens says, and a pick that no longer fits says why. When the partner sent it, or it was on no post because it asked only for what the partner had put up, the fix SHALL be on no post until it asks for something new.

#### Scenario: Post still there
- **WHEN** mina's cancelled offer was on jinsoul.blue's "spares", their second post, and mina fixes it
- **THEN** Offer on reads "spares"

#### Scenario: Post gone
- **WHEN** "spares" is off Trade by then
- **THEN** the page opens, Offer on names another of jinsoul.blue's posts, and the asks from "spares" read "Not on their lists"

#### Scenario: Post closed to other offers
- **WHEN** "spares" no longer holds "Open to other offers", and mina gives an objekt that is not on its Want
- **THEN** that give is marked "Not on their Want" and Send is disabled until it is removed

#### Scenario: Fixing one's own counter
- **WHEN** mina's counter kept only what jinsoul.blue had offered, it is cancelled, and mina fixes it
- **THEN** the gives are judged as in that counter, and the new offer is on none of jinsoul.blue's posts

#### Scenario: The post's owner fixes it
- **WHEN** jinsoul.blue fixes mina's offer on "spares" and asks only for what mina had put up
- **THEN** the new offer is on none of mina's posts

### Requirement: Sending a fix
Sending a fix SHALL create a new offer that the partner must accept. The cancelled offer SHALL stay cancelled, and every limit on a new offer SHALL apply. When the conversation has an open offer by then, the page SHALL say what sending does, and sending SHALL counter or replace that offer, as Sending while an offer is open says.

#### Scenario: Sent as it is
- **WHEN** mina presses Fix this offer and then Send, changing nothing
- **THEN** jinsoul.blue gets a new offer waiting for them, no trade is made, and the old card stays Cancelled without its button

#### Scenario: The partner was faster
- **WHEN** both open the page, and jinsoul.blue sends first
- **THEN** mina's Send counters that offer; if it keeps an objekt only jinsoul.blue's cancelled offer allowed, it is refused instead, saying that there is a newer offer in the chat, and nothing is stored

#### Scenario: Sent twice
- **WHEN** a fix that keeps such an objekt was stored but its answer was lost, and mina presses Send again
- **THEN** it says that there is already a newer offer in the chat, names no objekt to remove, and nothing more is stored

### Requirement: An offer that can't be fixed
An offer page address that names a cancelled offer to fix SHALL say that the offer can't be fixed, and offer Back, when the viewer is no party to it, it wasn't cancelled over an objekt, or a newer offer exists. The words SHALL be the same for all of these.

#### Scenario: Reloaded after another offer
- **WHEN** the sender reloads the page after the partner sent a new offer
- **THEN** it says that this offer can't be fixed, and offers Back

#### Scenario: Not cancelled over an objekt
- **WHEN** the address names an offer that was declined, or one cancelled by a block
- **THEN** both show the same words

### Requirement: A fix never reveals a block
An offer cancelled by a block SHALL show Cancelled with no reason, no mark and no Fix this offer, and its responses SHALL carry none of them. Whether a card holds the button SHALL depend only on the reason the card already shows and on newer offers, never on a block that exists now. When the partner can't be sent an offer, the page SHALL show the words Make offer shows, the same for a block and for a partner who can't trade.

#### Scenario: Cancelled by a block
- **WHEN** kaede.k blocks spam.seller22 while O-882 is open between them
- **THEN** both read Cancelled with no reason, as before, and no response says which objekt or person ended it

#### Scenario: Blocked afterwards
- **WHEN** O-881 was cancelled because mina traded #80, and mina then blocks jinsoul.blue
- **THEN** jinsoul.blue's card keeps its words and Fix this offer, and pressing it reads "This person isn't accepting messages"

#### Scenario: Partner can't trade
- **WHEN** mina has a trade block instead
- **THEN** pressing it reads the same words

### Requirement: Naming an objekt shows nothing new
The line, the mark and the notification SHALL name an objekt by what the card of that offer already shows both people. An ask for any copy SHALL never be named or marked as the objekt that ended an offer.

#### Scenario: Any serial
- **WHEN** an offer asks for any copy of Nien 205Z from a list that hides serials, and its owner trades one copy of it
- **THEN** the offer stays open, and nothing says that a copy went

### Requirement: Accept cancels the other offers
Accepting an offer SHALL cancel every other open offer that holds one of its specific objekts, saying who traded which objekt (see Who ended a cancelled offer), and SHALL notify both parties of each cancelled offer.

#### Scenario: Two other offers
- **WHEN** O-881 is accepted while O-874 and O-880 also hold JiWoo 108Z #88
- **THEN** both show Cancelled and say who traded JiWoo 108Z #88, and the parties of each are notified

### Requirement: Cancelling a trade in progress
Either party SHALL be able to cancel an in-progress trade until its first leg is verified (see `web-verified-trades`). Cancelling SHALL release its reservations.

#### Scenario: Free again
- **WHEN** T-1042 holds JiWoo 108Z #88 and is cancelled before any leg is verified
- **THEN** #88 can be put in an offer and accepted again

## MODIFIED Requirements

### Requirement: Accept creates a trade
Accepting SHALL first recheck every objekt in the offer against current ownership and transferability. For any-copy items, the giver must hold enough copies that are transferable and not reserved. If the recheck passes, accepting SHALL:
- create a trade, shown as T-<number>, with one leg per objekt;
- reserve every specific objekt in it;
- cancel the other offers that hold one (see Accept cancels the other offers).

Of two offers holding the same objekt, the first accepted wins.

#### Scenario: First accepted wins
- **WHEN** O-874 and O-881 both hold JiWoo 108Z #88, and O-881 is accepted
- **THEN** O-881 becomes trade T-1042, and O-874 shows Cancelled and says who traded JiWoo 108Z #88

#### Scenario: Owner sold it meanwhile
- **WHEN** the recipient accepts an offer whose objekt has left the sender's wallet
- **THEN** the accept is refused, naming the objekt, and the offer stays open

#### Scenario: Racing accepts
- **WHEN** two offers holding the same objekt are accepted at the same moment
- **THEN** exactly one becomes a trade, and the other is refused as reserved

### Requirement: Hints on an empty side
On a post, an empty side of the offer page SHALL suggest leaving it empty only where the post's tags take such a deal (see Tags of the post an offer is on):
- You give, on WTS or a closed post with no want list: "Nothing yet. Leave it empty to buy with money alone."
- You get, on WTB: "Nothing yet. Leave it empty to sell or give."

Else it SHALL read "Nothing yet." On no post both longer lines stay. The hint SHALL not change what can be sent. In a fix, see A side a fix leaves empty.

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

### Requirement: You pay on a sale post
An offer is a purchase while Offer on names a sale post and You give holds nothing, unless it is a counter or a fix that is none (see Money in a fix). For one, the builder SHALL show an open section headed "You pay" in place of the top-up, with an amount and a currency, paid by the sender. The currency SHALL start as the sale post's when it has a rate, else as the sender's own (see When exchange rates are missing). It SHALL always say that payment is outside the site and not verified.

#### Scenario: Opened from a sale post
- **WHEN** the sender, whose currency is USD, chooses Make offer on this post on rin.trades's sale post "spares", in KRW, with no match
- **THEN** "You pay" is open with an empty amount in KRW, there is no Add a money top-up, and Send offer is disabled because nothing is picked

#### Scenario: A post that also takes swaps
- **WHEN** Offer on names a sale post paired with a want list, and You give holds nothing
- **THEN** "You pay" shows, as on a post that only sells

#### Scenario: Have post
- **WHEN** Offer on names rin.trades's have list "doubles"
- **THEN** the builder shows Add a money top-up, closed, and no "You pay"

#### Scenario: A counter
- **WHEN** the sender counters an offer, and Offer on names a sale post
- **THEN** the builder shows the top-up, as the countered offer had it, and no "You pay"

#### Scenario: While the prices load
- **WHEN** the page opens from a sale post and the partner's lists are still loading
- **THEN** "You pay" shows a placeholder for its fields, and the offer can't be sent yet, matches or not
