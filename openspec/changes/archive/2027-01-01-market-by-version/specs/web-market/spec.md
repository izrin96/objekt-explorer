# Spec Delta

## ADDED Requirements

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
