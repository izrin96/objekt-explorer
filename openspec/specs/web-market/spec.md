# web-market Specification

## Purpose
The marketplace view of `apps/web`: which collections are for sale, at what floor, in the
viewer's currency.

## Requirements

### Requirement: Priced collection grid
`/market` SHALL show the collection grid with, per collection, the number of listings and
a price label: the floor price when one exists, a QYOP marker when every listing is
quote-your-own-price, and nothing when unlisted. Sorting SHALL offer the market sorts
including floor price with unpriced collections last. A priced-only switch and a floor
range SHALL filter through the `priced`, `floor_min` and `floor_max` URL parameters.

#### Scenario: Floor range
- **WHEN** the user sets a floor range of 1 to 5 in their currency
- **THEN** only collections whose floor converts into that range remain and the URL carries `floor_min=1&floor_max=5`

#### Scenario: Unpriced last
- **WHEN** the sort is floor price descending
- **THEN** every priced collection precedes every unpriced one

### Requirement: Currency preference
Settings SHALL offer a currency select over the server's rate table, default USD, persisted
per browser. Every price on `/market` and in the drawer's Market tab SHALL be shown in that
currency using the server's rates.

#### Scenario: Switch to KRW
- **WHEN** the user selects KRW and returns to `/market`
- **THEN** price labels are in won and reload keeps KRW

### Requirement: Trade-blocked sellers
Market's collection grid, floor prices, listing counts and the drawer's Market tab SHALL leave out sale lists owned by accounts under an active trade block.

#### Scenario: Floor without the blocked seller
- **WHEN** the cheapest listing of a collection belongs to a trade-blocked account
- **THEN** the collection's floor is the next cheapest listing, and the blocked listing does not appear

### Requirement: Daily price history
The server SHALL keep one record per collection per UTC day holding, in USD, the collection's floor price and median price, and its number of listings and of priced listings. Each figure SHALL be counted under the same rules as Market's floor: sale lists that are discoverable, listings with a collection, sellers without an active trade block or ban (see Trade-blocked sellers), one listing per copy per seller (see One listing per copy per seller), and prices converted to USD through the server's rate table. QYOP and unpriced listings count toward the number of listings only.

The server SHALL record the current day at least once an hour. A day's record SHALL hold the last recording made that day, so today's record changes until UTC midnight. A collection with no priced listing at a recording SHALL have no record for that day: a record written earlier that day SHALL be removed. A recording made while the server has no currency rates SHALL write and remove nothing. Records for past days SHALL never change, whatever happens to the listings or sellers afterwards. No record SHALL be created for a day before the first recording.

The site SHALL read a collection's records for the last 7, 30 or 90 days or all of them, together with the date of the collection's first record and its number of records. A range of N days SHALL cover today and the N − 1 days before it. This read SHALL also be offered as `GET /api/v1/market/{collectionSlug}/history`.

#### Scenario: Blocked seller
- **WHEN** at a recording the cheapest priced listing of SeoYeon 204Z belongs to a trade-blocked account
- **THEN** that day's floor for SeoYeon 204Z is the next cheapest listing's price, and the blocked listing is not counted

#### Scenario: Delisted today
- **WHEN** a recording at 14:05 UTC wrote today's record for a collection, and its last priced listing is removed before the 15:05 recording
- **THEN** after the 15:05 recording the collection has no record for today, and its records for earlier days are unchanged

#### Scenario: No rates
- **WHEN** a recording runs while the server's rate table is empty
- **THEN** no record is written or removed

#### Scenario: Later sanction
- **WHEN** a seller whose listing set a collection's floor on 10 October is banned on 12 October
- **THEN** the 10 October record still holds that floor, and records from 12 October leave the listing out

### Requirement: Price history chart
Once a collection has a record, the drawer's Market tab SHALL show a History row under its figures. The whole row SHALL be one control that opens and closes a chart of the collection's daily records, shows its state through its caret and to assistive technology, and is styled like the tab's "On Trade" row. The chart SHALL draw the floor as an area, the median as a dashed line and the number of listings as bars. A legend SHALL name Floor, Median and Listings. The price axis SHALL start at zero, never show a negative amount, and leave room above its highest tick so a flat series does not run along the plot's top edge. A range control SHALL offer 7 days, 30 days, 90 days and All, starting on 30 days. Prices SHALL be plotted in the viewer's currency at today's rate, and the tooltip SHALL say the converted amounts are approximate, without marking each value.

Beside the chart the tab SHALL read "Tracking since {date}", the collection's first record, and, when the range holds 2 or more records, "Current floor vs {date}", with the change from the first record in the range to the live floor. With fewer than 2 records in the range the chart SHALL show no "Current floor vs" line. Today's point SHALL follow the latest recording until UTC midnight. A day with no record between two recorded days SHALL be drawn as a gap: no bar, and the floor joined across it by a faded dashed line that runs only over the gap's own days, never across a recorded day.

A trend needs 7 records. While the collection has fewer than 7 records in the last 30 days, the tab SHALL show no change under Floor and no sparkline. Instead, the History row SHALL read "Tracking started {date}; daily changes appear from tomorrow" when its only record was written today, and "Tracking since {date}", the collection's first record, otherwise. With 7 or more, the History row SHALL show a sparkline of the daily floor labelled "Floor trend", drawn from the first record in those 30 days to today, and Floor SHALL show the change from that first record to the live floor. While its records span 7 days or fewer, the range SHALL be All and the range control SHALL not be shown. The floor in the tab's figures SHALL always be the live floor, never a record.

#### Scenario: Day one
- **WHEN** a collection's only record was written today, 13 October, and the viewer opens its Market tab
- **THEN** Floor, Listings, Sellers, Median and Highest show live figures, there is no change and no sparkline, the History row reads "Tracking started 13 Oct; daily changes appear from tomorrow", and opening it shows the All range with no range control and no "Current floor vs" line

#### Scenario: Two days
- **WHEN** a collection has records for 13 and 14 October only, and the viewer opens its Market tab on 14 October
- **THEN** Floor shows no change, there is no sparkline, the History row reads "Tracking since 13 Oct", and opening it shows the chart with no range control

#### Scenario: One old record
- **WHEN** a collection's only record is from 2 September and the viewer opens its Market tab on 14 October
- **THEN** the History row reads "Tracking since 2 Sep", not "daily changes appear from tomorrow"

#### Scenario: Trend
- **WHEN** a collection has records on 9 days of the last 30, the first of them 2 October
- **THEN** the History row shows the "Floor trend" sparkline running from 2 October to today across its full width, Floor shows the change from the 2 October floor to the live floor, and pressing anywhere on the row opens the chart

#### Scenario: Flat price
- **WHEN** every record in the range has a floor of $1
- **THEN** the price axis runs from $0 upward with no negative tick, and the listing bars rise from the same baseline as the floor area

#### Scenario: Legend
- **WHEN** the viewer opens the chart
- **THEN** a legend under it names Floor, Median and Listings, and the faded line across a gap has no legend entry

#### Scenario: 7-day range
- **WHEN** a collection has records from 1 September to 13 October and the viewer picks 7 days
- **THEN** the chart shows 7 to 13 October, and reads "Current floor vs 7 Oct" with the change from the 7 October floor to the live floor

#### Scenario: Gap
- **WHEN** a collection has records for 1 and 4 October and none for 2 and 3 October
- **THEN** the chart has no bars on 2 and 3 October, and the floor runs from 1 to 4 October as a faded dashed line

### Requirement: Most listed ordering
`/market`'s Most listed sort (`sort=supply`) SHALL order collections by their number of live listings as Market counts them (see One listing per copy per seller), so two sellers of one copy count twice, most first unless the direction is flipped. Collections with the same number SHALL be ordered by floor price, cheapest first with unpriced collections last, then by newest listing, most recent first, then by collection slug. This tie order SHALL be the same in both directions.

#### Scenario: Tie on count
- **WHEN** two collections each have 3 live listings, one with a floor of $2 and one with a floor of $1, and the sort is Most listed in either direction
- **THEN** the $1 collection comes before the $2 collection

#### Scenario: Unpriced tie
- **WHEN** two collections each have 5 live listings and every listing of one of them is quote-your-own-price
- **THEN** the priced collection comes before the quote-your-own-price one

### Requirement: Compare on Market
A signed-in user with a linked profile or a list SHALL have a Compare menu on `/market` with two groups: their profiles, and their lists, each list shown with its type badge. Picking a profile SHALL show only the collections that profile does not hold. Picking a list SHALL show only the collections on that list, those a rule wants included. The choice SHALL live in `cmp_type`, `cmp_to` and `cmp_mode`, and a banner SHALL name the target, a list by its name, and offer Cancel.

#### Scenario: One of my lists
- **WHEN** the user picks want list "binary hunt" in Market's Compare menu
- **THEN** the URL carries `cmp_type=list`, `cmp_to` with the list's ID and `cmp_mode=matches`, the banner names "binary hunt", and the grid shows only the listed collections that are on "binary hunt"

#### Scenario: A have list
- **WHEN** the user picks have list "spares"
- **THEN** the grid shows only the listed collections that are on "spares", with their listing counts and floor prices

#### Scenario: A profile
- **WHEN** the user picks one of their profiles
- **THEN** the grid shows only the listed collections that profile does not hold, as before

#### Scenario: Nothing listed
- **WHEN** nothing on the picked list is listed for sale
- **THEN** the page says nothing on that list is listed for sale

#### Scenario: Someone else's list in the URL
- **WHEN** the URL names a list that is not the user's own
- **THEN** Market ignores the comparison and shows the whole grid

#### Scenario: Cancel
- **WHEN** the user activates Cancel on the banner
- **THEN** the three parameters leave the URL and the whole grid returns

### Requirement: One listing per copy per seller
When one seller lists the same copy in more than one discoverable sale list, every Market figure (grid count and floor, listing table, the drawer's Market tab, the `/api/v1` stats and history, the daily price history) SHALL count only that seller's cheapest listing: priced before QYOP, QYOP before unpriced, then the lowest USD price, then the newest. A copy in a set is not compared (see Sets stay out of Market). Hide-serial listings and different sellers' listings of one copy SHALL each count.

#### Scenario: One copy in two lists
- **WHEN** a seller lists Nakyoung d207 #12 in two sale lists, at 5 USD and at 7 USD, and nobody else lists Nakyoung d207
- **THEN** Market shows 1 listing for Nakyoung d207, its floor is 5 USD, and the listing table shows only the 5 USD listing

#### Scenario: Priced beats QYOP
- **WHEN** a seller lists one copy as QYOP in one sale list and at 10 USD in another
- **THEN** Market shows the 10 USD listing and counts one listing

#### Scenario: Same price
- **WHEN** a seller lists one copy at 5 USD in two sale lists
- **THEN** Market shows the newer listing and counts one listing

#### Scenario: Hidden serial
- **WHEN** a seller lists one copy at 7 USD in a sale list and at 5 USD in a sale list that hides serials
- **THEN** Market counts and shows both listings, so neither reveals which copy the hidden one is

#### Scenario: Unshown list
- **WHEN** a seller lists one copy at 3 USD in a sale list that is not discoverable and at 6 USD in a discoverable one
- **THEN** Market shows the 6 USD listing

#### Scenario: Different sellers
- **WHEN** two sellers each list the same copy in a sale list
- **THEN** Market counts two listings and shows both

#### Scenario: History
- **WHEN** a recording runs while a seller lists one copy in three sale lists that show serials
- **THEN** that day's record counts the copy as one listing, and its median uses only that seller's cheapest listing of it

#### Scenario: Cheaper copy inside a set
- **WHEN** a seller has Nakyoung d207 #12 in a set on one sale list, with its own stored price of 3 USD, and loose at 7 USD on another
- **THEN** Market shows the 7 USD listing and counts one listing

### Requirement: Sets stay out of Market
An objekt that is in a set on a sale list SHALL be no listing there, whether or not the set is missing an objekt. It SHALL count in no figure: the grid's count, floor and QYOP mark, the listing table, the Market tab, the `/api/v1` stats and history, and the daily price record. A set's price SHALL set no floor and no median.

#### Scenario: Only in a set
- **WHEN** the only sale entry for Lynn 101Z is in a set of 4 at $9.00
- **THEN** Market shows Lynn 101Z with no listing and no price

#### Scenario: Ungrouped
- **WHEN** the seller ungroups that set, and Lynn 101Z has its own price of $3.00
- **THEN** Market shows one listing at $3.00

#### Scenario: Daily record
- **WHEN** an hourly recording runs while a seller has SeoYeon 204Z loose at $6.00 and another copy of it in a set
- **THEN** that day's record counts one listing, with a floor of $6.00

### Requirement: Version of a listing
Market SHALL take a listing's version from the copy it names, on a list that hides serials too: RS when the copy is marked as a reprint, Original when it is not. A copy that can be a reprint and is too new to be marked (see `web-want-versions` A copy too new to be marked) SHALL count in every figure for both versions together, and in no figure of one version. Every listing of a collection that can't be a reprint SHALL be Original.

#### Scenario: Hidden serial
- **WHEN** a sale list hides serials and lists the reprint JiWoo 107Z #1270 at $2.00
- **THEN** it counts as RS, and its serial shows nowhere

#### Scenario: Just bought
- **WHEN** rin.trades buys JiWoo 107Z from Cosmo and lists it 5 minutes later at $1.00, and the only other listing is an original at $5.00
- **THEN** Market counts 2 listings and shows a floor of $5.00
- **AND** while no RS is for sale, the Market tab counts it in Listings and Sellers, and takes Floor, Median and Highest from the originals

#### Scenario: Marked since
- **WHEN** that copy is then marked as a reprint
- **THEN** the tile shows an Original floor of $5.00 and an RS floor of $1.00

### Requirement: Floor per version
As an exception to Priced collection grid, while an RS copy of a collection is for sale, its tile on `/market` SHALL show a price line for each version for sale, Original before RS: the version's name, then its floor, QYOP or Ask. The number of listings SHALL stay that of both together. A tile with no RS for sale SHALL show one line without a name: the Original's price, or, when every listing is too new to be marked, the price of those.

#### Scenario: Both for sale
- **WHEN** JiWoo 107Z has 12 originals for sale from $5.00 and 5 reprints from $2.00
- **THEN** its tile shows 17 listings, "Original $5.00+" and "RS $2.00+"

#### Scenario: Only reprints
- **WHEN** only reprints of SeoYeon 104Z are for sale, from $3.00
- **THEN** its tile shows "RS $3.00+" alone, and no RS on its picture

#### Scenario: No reprint
- **WHEN** only originals of JiWoo 107Z are for sale, from $5.00
- **THEN** its tile shows "$5.00+", as before

#### Scenario: One version without a price
- **WHEN** every original is QYOP and the reprints start at $2.00
- **THEN** the tile shows "Original QYOP" and "RS $2.00+"

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the RS line
- **THEN** it reads Reprint and the price

### Requirement: Sorting and filtering two floors
As an exception to Priced collection grid, with no version chosen `/market` SHALL sort a collection with two floors by the lower of them, and the floor range SHALL keep it when either is in the range. Both lines SHALL show in either case.

#### Scenario: Range around the original
- **WHEN** JiWoo 107Z has an Original floor of $5.00 and an RS floor of $2.00, and the range is $4 to $6
- **THEN** JiWoo 107Z shows, with both lines

#### Scenario: Range between them
- **WHEN** the range is $3 to $4
- **THEN** JiWoo 107Z does not show

#### Scenario: Sorted by floor
- **WHEN** the sort is floor price ascending, and SeoYeon 104Z has one floor of $3.00
- **THEN** JiWoo 107Z comes before SeoYeon 104Z

### Requirement: Version filter on Market
`/market` SHALL offer the Version filter of `web-reprints`, with All, Original and RS, the same URL parameter, chip and Reset, unless none of the viewer's selected artists has reprints. With a version chosen, only collections with a listing of it SHALL show, and the count, price, newest listing, sorts, Priced only, floor range and the total of listings SHALL take only its listings. A copy too new to be marked SHALL be in neither.

#### Scenario: Looking for reprints
- **WHEN** a visitor chooses RS
- **THEN** JiWoo 107Z shows 5 listings and "RS $2.00+", a collection with only originals is gone, and the URL carries `version=reprint`

#### Scenario: Floor range of one version
- **WHEN** Original is chosen and the range is $1 to $3
- **THEN** JiWoo 107Z, with an Original floor of $5.00 and an RS floor of $2.00, does not show

#### Scenario: Most listed
- **WHEN** RS is chosen and the sort is Most listed
- **THEN** collections are ordered by their number of RS listings

#### Scenario: Only idntt selected
- **WHEN** the viewer has selected idntt alone
- **THEN** there is no Version filter

### Requirement: Version on the Market tab
While an RS copy of the collection is for sale, or a day of its history counted one, the drawer's Market tab SHALL offer a Version dropdown with All, Original and RS. It SHALL start on All, or on the version chosen on `/market`. Original or RS SHALL limit the five figures and the listings to that version. With no listing of it, the figures SHALL say so as for an unlisted collection.

#### Scenario: One version
- **WHEN** a viewer opens the Market tab of JiWoo 107Z and chooses RS
- **THEN** Floor, Listings, Sellers, Median and Highest are those of the 5 reprints, and only they are listed

#### Scenario: From a filtered Market
- **WHEN** the viewer has chosen RS on `/market` and opens JiWoo 107Z
- **THEN** the tab starts on RS

#### Scenario: Original only
- **WHEN** a collection has no RS for sale and none in its history
- **THEN** the tab has no dropdown and looks as before

### Requirement: Market tab with both versions
As an exception to Objekt drawer in `web-objekt-browser`, while an RS copy is for sale and All is chosen, the tab SHALL show Floor with one line per version for sale, then Listings and Sellers over both, and no Median, no Highest and no change under Floor. The table SHALL list every listing, each reprint with its RS chip.

#### Scenario: Both for sale
- **WHEN** a viewer opens the Market tab of JiWoo 107Z on All
- **THEN** Floor reads "Original $5.00" and "RS $2.00", Listings 17 and Sellers 9, and all 17 are listed

#### Scenario: A seller of both
- **WHEN** one seller lists an original and a reprint
- **THEN** Sellers counts them once under All, and once under each version

### Requirement: Daily record per version
Beside the figures of Daily price history, each record SHALL hold the floor, the median and the number of listings of the Original and of RS, counted under the same rules at the same recording. A version with no priced listing SHALL have no floor and no median in it. A recording that can't tell the versions apart, because the marks can't be read, SHALL write and remove nothing. A past record SHALL never be split or changed.

#### Scenario: Both for sale
- **WHEN** a recording runs with originals of JiWoo 107Z from $5.00 and reprints from $2.00
- **THEN** today's record holds a floor of $2.00 for both together, $5.00 for the Original and $2.00 for RS

#### Scenario: No reprint
- **WHEN** a recording runs with only originals for sale
- **THEN** the Original's figures equal those for both, and RS has 0 listings

#### Scenario: Marks out of reach
- **WHEN** the marks can't be read at 14:05 UTC and can at 15:05
- **THEN** the record of 13:05 stands until 15:05

### Requirement: Marking behind in a record
In a record, a copy SHALL stay too new to be marked until the job that marks copies has passed its mint.

#### Scenario: Marking behind
- **WHEN** the job that marks copies is two hours behind, and an RS copy of JiWoo 107Z minted an hour ago is listed
- **THEN** today's record counts it for both together and in neither version, and a recording after the mark counts it as RS

### Requirement: Price history of one version
With Original or RS chosen on the Market tab, the History row, its trend, the change under Floor and the chart SHALL be those of that version's records, by the rules of Price history chart, "Tracking since" being its first record. On All they SHALL be those of both together; once a day of the history has counted an RS copy, All SHALL show no trend and no change, and the chart SHALL say that it counts Original and RS together.

#### Scenario: Original's trend
- **WHEN** the Original of JiWoo 107Z has 9 records in the last 30 days, its floor $5.00 on the first and now, and a reprint has been for sale at $2.00 since last week
- **THEN** Original shows no fall, in the figure, the trend or the chart

#### Scenario: All
- **WHEN** the viewer goes back to All
- **THEN** the History row reads "Tracking since" with the collection's first record, and the opened chart shows every day recorded and says it counts both together

#### Scenario: Reprint's history
- **WHEN** the viewer chooses RS
- **THEN** the chart starts at the first day a priced RS copy was recorded

### Requirement: Days recorded before the split
A day recorded before the reprint sale opened SHALL count as the Original's. A day recorded since, but before records were kept per version, SHALL show under All only: Original and RS SHALL leave it out as a day with no record, and when its range holds such days, their chart SHALL name the first and the last of them and say that they are left out because the two were recorded together.

#### Scenario: Before the sale
- **WHEN** a viewer opens the 90-day chart of JiWoo 107Z on Original
- **THEN** the days up to 26 December 2026 show as they were recorded

#### Scenario: Between
- **WHEN** records per version began on 14 January 2027
- **THEN** on Original, 27 December to 13 January is a gap with the faded line across it, and a line under the chart says that 27 December to 13 January are left out because both were recorded together

#### Scenario: Out of range
- **WHEN** the range holds only days recorded per version
- **THEN** that line does not show
