# web-reprints Specification

## Purpose
Shows which copies of an objekt are from Cosmo's Reprint Series, with an RS chip wherever a single copy appears, a still rainbow rim on every card with the chip, stars on hover, a turning rim, glow and stars on the drawer's large card, and a field in the public API.

## Requirements

### Requirement: Reprint chip
Wherever the site shows a single copy, it SHALL mark a reprint with an RS chip that reads Reprint to assistive technology. An original or undecided copy SHALL show nothing.

#### Scenario: On a bound sale list
- **WHEN** a visitor opens sale list "spares", which holds JiWoo 107Z #12 and the reprint #1270
- **THEN** #1270 shows RS above its price and #12 does not

#### Scenario: In an offer
- **WHEN** rin.trades offers the reprint JiWoo 107Z #1270
- **THEN** both sides see RS on it in the builder, the offer, the chat card and the trade page

#### Scenario: Hidden serials
- **WHEN** a bound list hides serials and holds a reprint
- **THEN** its tile shows RS and still no serial

#### Scenario: Market listings
- **WHEN** a viewer opens the Market tab of JiWoo 107Z, listed as an original and as a reprint
- **THEN** the reprint's row shows RS

### Requirement: Reprint chip on a stack
A tile that stands for several copies SHALL show RS only when all of them are reprints. Where opening it lists its copies, each copy that is one SHALL show the chip. Where the drawer lists none, as for a list that hides serials, its card SHALL be marked only when all of them are. A set SHALL show RS only when every objekt in it is a reprint, and mark each of them where it shows them one by one.

#### Scenario: A mixed stack
- **WHEN** duplicates are combined and a tile stands for one original and two reprints
- **THEN** the tile shows no RS, and its drawer marks the two

#### Scenario: A mixed stack with hidden serials
- **WHEN** a list hides serials and the tile for one original and two reprints is opened
- **THEN** the drawer's card has no RS, rim or stars

#### Scenario: A set with both versions
- **WHEN** a set on Trade holds JiWoo 107Z #12 and the reprint #1270
- **THEN** the set shows no RS, and opening it marks one of its two JiWoo 107Z

### Requirement: Reprint chip in the picker with hidden serials
In the offer picker, a set on a list that hides serials SHALL be marked as any other set. An any-serial item SHALL show RS only when every copy it can take is a reprint. Beside a set on the same list, it SHALL count every copy the list holds of the collection, reserved ones and the set's own too, so that the mark never tells which of them is in a trade. The chip SHALL come with no serial.

#### Scenario: Any serial, all reprints
- **WHEN** "quiet sale" hides serials and lists two JiWoo 107Z, both reprints, and a buyer opens You get
- **THEN** the tile shows RS and reads "Any serial · 2 available"

#### Scenario: Any serial, both versions
- **WHEN** one of those two is an original
- **THEN** the tile shows no RS

#### Scenario: A set of reprints
- **WHEN** every objekt of a set on "quiet sale" is a reprint
- **THEN** the set shows RS in the picker and under You get, with no serial

#### Scenario: A set with both versions
- **WHEN** a set on "quiet sale" holds an original and a reprint of JiWoo 107Z
- **THEN** the set shows no RS, and its objekts read "JiWoo 107Z · any serial" and "JiWoo 107Z (Reprint) · any serial" where they are named one by one, in the picker and under You get

#### Scenario: Loose reprints beside a set's original
- **WHEN** "quiet sale" holds an original of JiWoo 107Z in a set and two loose reprints of it, and the set's copy is then reserved
- **THEN** the any-serial tile shows no RS, before and after

### Requirement: No mark without a copy
A tile or entry that names a collection and no copy SHALL show no reprint mark, except an any-serial item in the offer picker (see Reprint chip in the picker with hidden serials) and an entry its owner marked as RS (see Mark on an RS entry, and `web-want-versions` Version label on a want tile). A Market tile SHALL name RS beside the price of the reprints for sale, never on its picture (see `web-market` Floor per version). A sent offer's ask for any copy SHALL show none.

#### Scenario: Home and want lists
- **WHEN** a visitor sees JiWoo 107Z on the home page, or on a want list or an unbound list whose owner has not marked it as RS
- **THEN** no RS shows

#### Scenario: A want of RS
- **WHEN** a visitor opens a want list that wants JiWoo 107Z as RS
- **THEN** its tile shows RS

#### Scenario: A Market tile
- **WHEN** a visitor opens `/market` while a reprint of JiWoo 107Z is for sale
- **THEN** its tile has RS beside a price, and no RS chip, rim or stars on the picture

### Requirement: Reprint glow
The large card in the objekt drawer SHALL look as Cosmo shows a reprint when the copy it was opened from is one, or the entry is one its owner marked as RS: a thin rainbow rim with a soft glow, and a faint pastel sheen on the photo. The rim's colours SHALL turn slowly, and stay still with reduced motion. The card itself SHALL not tilt or move. The turning rim, the glow and the sheen SHALL show nowhere else.

#### Scenario: Opening a reprint
- **WHEN** a visitor opens the reprint JiWoo 107Z #1270 from a profile
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and stays in place

#### Scenario: Opening an original
- **WHEN** a visitor opens JiWoo 107Z #12, or the collection from the home page
- **THEN** the drawer's card has none of them

#### Scenario: Opening an RS entry
- **WHEN** a visitor opens JiWoo 107Z, marked as RS, from the unbound sale list "season one"
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and the drawer lists no copy of the owner's

### Requirement: Reprint sparkles
A card with the reprint glow SHALL also have small glowing stars and dust on its photo and a few stars just around it. The stars SHALL twinkle while the card is open. With reduced motion they SHALL only rest in place. They SHALL never take a click, cover the front's serial or RS chip, or be announced.

#### Scenario: Reduced motion
- **WHEN** the visitor's system asks for reduced motion
- **THEN** the stars show and do not twinkle, and the rim's colours do not turn

#### Scenario: Flipping the card
- **WHEN** the visitor clicks the card where a star sits
- **THEN** the card flips as it does without stars, and its rim, glow and stars turn with it

#### Scenario: Grids
- **WHEN** the same reprint shows on a profile's grid, in a list or in an offer, with no pointer or focus on it
- **THEN** it has the RS chip and the still rim, and no stars, dust, glow or sheen

### Requirement: Reprint in the public API
An objekt read as a single copy through `/api/v1` SHALL carry `reprint: true` when it is a reprint, and no such field otherwise.

#### Scenario: Owned objekts
- **WHEN** a client reads the objekts of an address that holds the reprint #1270 and the original #12
- **THEN** #1270 carries `reprint: true` and #12 has no `reprint` field

### Requirement: Reprint in one-line summaries
As an exception to Reprint chip, the one-line summary of an offer or trade, in My trades and on a collapsed offer in chat, SHALL mark each reprint it names with the word Reprint after the name, in the viewer's language, in place of the chip. The summary names what the viewer gets first, then what they give, each side behind its mark (see Each side of an offer card says which way it goes in `web-chat`). An ask for any copy SHALL show no mark there (see No mark without a copy).

#### Scenario: My trades row
- **WHEN** rin.t gives the reprint JiWoo 107Z #1270 for mia's SeoYeon 204Z #537, and opens My trades
- **THEN** the row reads "SeoYeon 204Z" behind the mark for coming in and "JiWoo 107Z (Reprint)" behind the mark for going out

#### Scenario: An original
- **WHEN** the same trade gives JiWoo 107Z #12, an original
- **THEN** the row reads "SeoYeon 204Z" and "JiWoo 107Z", with no mark for a reprint

#### Scenario: Any copy asked for
- **WHEN** an open offer asks for any JiWoo 107Z
- **THEN** its row names JiWoo 107Z with no mark

#### Scenario: More objekts than the line names
- **WHEN** a side gives four objekts and only the fourth is a reprint
- **THEN** the line names the first two and "+2", with no mark

### Requirement: Reprint in trade notifications
An in-app trade notification that names a copy's serial SHALL say, with the word Reprint after the serial, when that copy is a reprint: a wrong copy sent, declined, coming up for automatic acceptance or accepted automatically, and an objekt that left the giver's wallet. It SHALL say what was known when the notification was written. A notification stored before this rule SHALL keep its text.

#### Scenario: Wrong copy sent
- **WHEN** rin.trades sends the reprint JiWoo 107Z #1270 where T-1042 asks for the original #12
- **THEN** both parties' bells say that #1270 (Reprint) was sent where the trade asks for #12

#### Scenario: Wrong copy declined
- **WHEN** mia declines that copy
- **THEN** rin.trades's bell says that mia declined #1270 (Reprint) and still needs #12

#### Scenario: Accepted automatically
- **WHEN** that copy's deadline passes instead
- **THEN** both bells say that #1270 (Reprint) was accepted in place of #12

#### Scenario: Left the wallet
- **WHEN** the reprint #1270, which rin.t owes in a trade, leaves their wallet
- **THEN** the notification names #1270 (Reprint)

#### Scenario: Stored before
- **WHEN** a user opens a notification about #1270 that was written before this rule
- **THEN** it reads as it did, with no mark

### Requirement: Reprint on a collapsed offer
A collapsed offer in a chat thread SHALL show the RS chip on each small thumbnail that stands for a reprint. A thumbnail of an ask for any copy SHALL show none.

#### Scenario: Older countered offer
- **WHEN** a thread holds an older countered offer in which the viewer gives the reprint JiWoo 107Z #1270 for SeoYeon 204Z #537
- **THEN** its collapsed line shows RS on the JiWoo 107Z thumbnail only, and its summary reads "SeoYeon 204Z" and "JiWoo 107Z (Reprint)", each behind its side's mark

#### Scenario: Screen reader
- **WHEN** a screen reader reads that collapsed line
- **THEN** it reads Reprint once, from the summary

### Requirement: Version filter
A profile's collection page and the page of a list bound to a profile SHALL offer a Version filter with All, Original and RS, All being the default, for every visitor. Trade SHALL offer it too (see `web-trade-browse` Version filter on Trade), and so SHALL some lists that name no copies (see Version filter on a list that names no copies). RS SHALL read Reprint to assistive technology. No other list, nor the Cosmo spin account's collection page, SHALL offer it.

#### Scenario: Reprints of a collection
- **WHEN** a visitor opens rin.t's collection, which holds JiWoo 107Z #12 and the reprint #1270, and chooses RS
- **THEN** the grid shows #1270 and not #12, and the count line counts only what is shown

#### Scenario: A bound have list
- **WHEN** a visitor chooses Original on rin.t's have list "spares", bound to a profile
- **THEN** every reprint on it is hidden

#### Scenario: A want list
- **WHEN** a visitor opens mia's want list, which wants JiWoo 107Z
- **THEN** there is a Version filter, on All

### Requirement: What the Version filter matches
On a profile and a list, RS SHALL match a copy marked as a reprint, and Original every other copy, one too new to be marked included. A row that stands for no copy, as Show missing adds, SHALL match neither. The filter SHALL work the same where a list hides serials, in Compare and at a checkpoint, and combine with every other filter and the search. On Trade it SHALL match as `web-trade-browse` says, where a copy too new to be marked matches neither (see Version not known on Trade).

#### Scenario: Hidden serials
- **WHEN** bound list "quiet sale" hides serials and holds an original and a reprint of JiWoo 107Z, and a visitor chooses Original
- **THEN** one JiWoo 107Z tile shows, with no RS and no serial

#### Scenario: Show missing
- **WHEN** Show missing is on and the viewer chooses Original or RS
- **THEN** no missing collection shows

#### Scenario: Compare
- **WHEN** mia compares "spares" with their own profile for what is missing, and chooses RS
- **THEN** only the reprints among those entries show

#### Scenario: Checkpoint
- **WHEN** a viewer sets a checkpoint and chooses RS
- **THEN** the copies held at that time that are marked as reprints today show

#### Scenario: A set with both versions
- **WHEN** a set on "spares" holds JiWoo 107Z #12 and the reprint #1270, and a visitor chooses RS
- **THEN** the set shows whole, as Filters keep a set whole in `web-lists` says

#### Scenario: A new copy on a list and on Trade
- **WHEN** a have list holds a JiWoo 107Z too new to be marked, and a visitor chooses Original on the list's page, then on Browse
- **THEN** the copy shows on the list's page and not on Browse

### Requirement: Version filter on the URL
The choice SHALL be in the page URL as `version=original` or `version=reprint`, and absent for All. An unknown value SHALL count as All. While a version is chosen, a chip SHALL name it and remove it, Reset SHALL clear it, and below `md`, where the control is in the filter sheet, the Filters button's count SHALL include it.

#### Scenario: Shared link
- **WHEN** rin.t sends the link of "spares" with RS chosen and mia opens it
- **THEN** mia sees only its reprints, with the chip "Version: RS"

#### Scenario: Unknown value
- **WHEN** a list is opened with `?version=first`
- **THEN** every entry shows and no chip does

#### Scenario: Phone
- **WHEN** a visitor at 390 px opens Filters, chooses RS and closes the sheet
- **THEN** the Filters button shows 1, the chip "Version: RS" shows, and removing the chip shows every copy again

### Requirement: Version filter with Combine
With duplicates combined, a tile SHALL stand for only the copies of the chosen version: its count, price, mark and drawer SHALL take no other copy into account.

#### Scenario: A stack with both versions
- **WHEN** a profile holds one original and two reprints of JiWoo 107Z, Combine is on, and the viewer chooses RS
- **THEN** one tile shows with the count 2 and RS, and its drawer lists the two reprints

#### Scenario: The filter is removed
- **WHEN** the viewer goes back to All
- **THEN** the tile shows the count 3 and no RS

### Requirement: Selecting one version
Select all SHALL take only what the Version filter shows. On a bound sale list, Set price after it SHALL then price only the loose copies of the chosen version; objekts in a set SHALL keep the set's price.

#### Scenario: Price every reprint
- **WHEN** the owner of a bound sale list with 40 originals and 25 reprints, none in a set, chooses RS, Select all and Set price, and saves $4.00
- **THEN** the 25 reprints are priced at $4.00 and the 40 originals keep their prices

#### Scenario: Duplicates combined
- **WHEN** the owner does the same with Combine on, where some tiles held both versions
- **THEN** the result is the same

#### Scenario: A set with both versions
- **WHEN** a set with one reprint and one original is on the same list
- **THEN** Set price leaves the set's price as it is

### Requirement: Adding one version to a list
While a version is chosen on a profile's collection page, Add to list SHALL offer and add only copies of that version to a list bound to the same profile, with Combine on or off and while the collection is still loading. Other lists SHALL take what they take today.

#### Scenario: Combined tile
- **WHEN** rin.t, with Combine on and RS chosen, adds the JiWoo 107Z tile to a have list bound to this profile
- **THEN** the dialog lists only the reprints' serials, and only they are added

#### Scenario: Still loading
- **WHEN** they do so before every copy of a very large collection has loaded
- **THEN** the dialog says that only the copies loaded so far are listed and added, the reprints loaded so far are added, and no original is

#### Scenario: Want list
- **WHEN** they add the same tile to a want list
- **THEN** the collection is added, with no version

### Requirement: Mark on an RS entry
On an unbound sale list, a tile whose entries are all marked as RS by the list's owner SHALL show the RS chip, for every visitor, and so SHALL its line in the select bar. A tile with an entry that is Original or has no version SHALL show no chip.

#### Scenario: Not combined
- **WHEN** a visitor opens "season one", which holds JiWoo 107Z as Original and as RS, with duplicates not combined
- **THEN** the RS entry's tile shows RS and the other tile shows no mark

#### Scenario: Combined
- **WHEN** the visitor combines duplicates
- **THEN** the one tile shows no RS on its picture, and its lines name each version

#### Scenario: Two RS copies combined
- **WHEN** the list holds two JiWoo 107Z, both RS, and duplicates are combined
- **THEN** the tile shows RS

### Requirement: Reprint rim on a card
A card that shows the RS chip SHALL also have a thin rainbow rim just inside its edge, at every size. The rim SHALL stand still. A card, stack or set without the chip SHALL have no rim. A set that shows RS SHALL have the rim on each objekt it draws. The rim SHALL not hide the chip, a match outline, the focus ring or a card's selected ring. The border of a ticked picker tile covers the rim while it is ticked.

#### Scenario: A grid
- **WHEN** a visitor opens a profile that holds JiWoo 107Z #12 and the reprint #1270
- **THEN** #1270 has the RS chip and a still rim, and #12 has neither

#### Scenario: A matched tile on Trade
- **WHEN** a reprint is one of the matches on a post
- **THEN** its tile has the match outline around it and the rim inside

#### Scenario: A want for RS
- **WHEN** a want list wants JiWoo 107Z as RS
- **THEN** its tile has the RS chip and the rim

#### Scenario: A mixed stack
- **WHEN** duplicates are combined and a tile stands for one original and two reprints
- **THEN** the tile has no chip and no rim

#### Scenario: A set
- **WHEN** one set holds only reprints and another holds an original and a reprint
- **THEN** each objekt drawn for the first has the rim, and none of the second's has

### Requirement: Stars on a card
A card with the rim that is at least 100 px wide SHALL show 16 small stars on its photo while a mouse is over it, or while it or the tile it fills has visible keyboard focus. They SHALL twinkle, and fade in and out within a quarter of a second. They SHALL keep clear of the RS chip, the pin and lock tab, the band with the serial and the corner controls. They SHALL never take a click or be announced.

#### Scenario: Hover
- **WHEN** a visitor moves the mouse onto a reprint in a grid, then off it
- **THEN** the stars fade in and twinkle, then fade out

#### Scenario: Clicking on a star
- **WHEN** the visitor clicks the card where a star sits
- **THEN** the card opens as it does without stars

#### Scenario: Keyboard
- **WHEN** a visitor reaches a reprint with the Tab key, in a grid or a picker
- **THEN** it has the focus ring and the stars until the focus moves on

#### Scenario: Touch
- **WHEN** a visitor taps a reprint on a phone
- **THEN** the card shows no stars, and the drawer opens with its own look

#### Scenario: A small tile
- **WHEN** the mouse is over a reprint's 40 px tile on Trade
- **THEN** it has the rim and no stars

#### Scenario: Reduced motion
- **WHEN** the visitor's system asks for reduced motion and the mouse is over a reprint
- **THEN** the stars show at full size and do not move

### Requirement: Version filter on a list that names no copies
A want list SHALL offer the Version filter, for every visitor, while an entry of it can be a reprint (see `web-lists` Version of an entry). A sale list not bound to a profile SHALL offer it while an entry of it names a version. Either SHALL also offer it while a version is chosen, and until the page is left when it was opened with one. Neither the other filters nor Compare SHALL make it come or go. Its control, URL parameter, chip and Reset SHALL be those of the other lists.

#### Scenario: A want list with no version named
- **WHEN** a visitor opens a want list that wants JiWoo 107Z as Any
- **THEN** the Version filter shows

#### Scenario: Nothing can be a reprint
- **WHEN** a want list holds only Lynn CC366, a Cream02 objekt
- **THEN** there is no Version filter

#### Scenario: A sale list that names none
- **WHEN** no entry of an unbound sale list names a version
- **THEN** there is no Version filter

#### Scenario: A link with a version
- **WHEN** a visitor opens that sale list with `?version=reprint`
- **THEN** the filter shows on RS with its chip, and choosing All brings every entry back and leaves the filter and the focus where they are

#### Scenario: Another filter
- **WHEN** a visitor filters a want list by a member whose wants can't be reprints
- **THEN** the Version filter stays

### Requirement: What Version keeps on a want list
As an exception to What the Version filter matches, on a want list RS SHALL keep a want for RS, and a want for Any of a collection that can be a reprint. Original SHALL keep a want for Original and a want for Any. A tile SHALL look as it does without the filter. The filter SHALL combine with every other filter, the search, Compare and Show my matches, and SHALL not change rule tiles.

#### Scenario: Wants under RS
- **WHEN** a want list wants JiWoo 107Z as RS, SeoYeon 104Z as Any, Lynn 101Z as Original and Lynn CC366 as Any, and a visitor chooses RS
- **THEN** JiWoo 107Z shows with RS, SeoYeon 104Z shows with no version, and the count line says 2

#### Scenario: Wants under Original
- **WHEN** the visitor chooses Original
- **THEN** SeoYeon 104Z, Lynn 101Z and Lynn CC366 show, and JiWoo 107Z does not

#### Scenario: Both versions wanted
- **WHEN** the list wants JiWoo 107Z as Original and as RS, and a visitor chooses RS
- **THEN** only its RS tile shows, with its own count

#### Scenario: The owner sets a version while filtering
- **WHEN** mia has chosen RS on their own want list and sets an RS tile to Original
- **THEN** the tile leaves the page, and shows again under All

### Requirement: What Version keeps on an unbound sale list
As an exception to What the Version filter matches, on a sale list not bound to a profile RS SHALL keep the entries marked as RS, and Original those marked as Original and every entry of a collection that can't be a reprint. An entry with no version, of a collection that can be a reprint, SHALL show under All only.

#### Scenario: A sale list with both
- **WHEN** an unbound sale list has JiWoo 107Z as Original at $5.00 and as RS at $2.00, with Combine on, and a visitor chooses RS
- **THEN** its tile shows the RS price alone

#### Scenario: No version said
- **WHEN** that list also has SeoYeon 104Z with no version
- **THEN** SeoYeon 104Z shows under All, and under neither Original nor RS
