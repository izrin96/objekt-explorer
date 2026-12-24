# Spec Delta

## ADDED Requirements

### Requirement: Buying words on an objekt of a sale post
On an objekt opened from a sale strip or its "+N" sheet, the button for Make offer for this objekt SHALL say what it starts. Opened from the sheet, it SHALL read "Buy for {price}", in the list's currency, when the sheet shows one price above 0 and no copy is QYOP, else "Name your price", also on a sale list with no currency. Opened from a strip's tile, where no price is known, it SHALL read "Offer to buy".

#### Scenario: One price
- **WHEN** a signed-in user opens SeoYeon 204Z, shown at $6.00, from the "+N" sheet of rin.trades's sale list "spares"
- **THEN** the button reads "Buy for $6.00", and the offer page opens with $6.00 in "You pay"

#### Scenario: No single price
- **WHEN** the sheet shows the objekt as QYOP, "No price", "$0.00" or "$5.00–$8.00"
- **THEN** the button reads "Name your price"

#### Scenario: A list with no currency
- **WHEN** a user opens an objekt from the "+N" sheet of a sale list that has no currency
- **THEN** the button reads "Name your price"

#### Scenario: From a strip
- **WHEN** a user opens an objekt from the tile of a sale strip on Browse, where no price shows
- **THEN** the button reads "Offer to buy"

#### Scenario: Have post
- **WHEN** a user opens an objekt from a HAVE strip or its sheet
- **THEN** the button reads "Make offer for this objekt"

### Requirement: Make offer keeps its name on a row and a post
The row's Make offer and Make offer on this post SHALL keep their names on every post, sale posts included, since a row can cover several posts and a post holds several objekts. The offer page SHALL say what the offer is once it opens (see `web-trade-offers` Offer to buy title).

#### Scenario: A row with a sale post
- **WHEN** a user sees a row whose only post is rin.trades's sale list "spares"
- **THEN** the row reads "Make offer", and that post's menu reads "Make offer on this post"

## MODIFIED Requirements

### Requirement: Make offer for one objekt of a post
An objekt opened from a have or sale strip of another person's post, or from that strip's "+N" sheet, SHALL show a line in the objekt view offering Make offer for this objekt (named as Buying words on an objekt of a sale post says) wherever that post's menu offers an enabled Make offer on this post. It opens the offer builder asking for that collection from that strip's list (see `web-trade-offers` Ask for one objekt of a post). A near match keeps its own line instead.

#### Scenario: From a have strip
- **WHEN** a signed-in user opens SeoYeon 204Z from the HAVE strip of rin.trades's post "doubles" and activates Make offer for this objekt
- **THEN** the objekt view closes and rin.trades's offer page opens addressed to "doubles", asking for SeoYeon 204Z from "doubles"

#### Scenario: From the sheet
- **WHEN** a signed-in user opens an objekt from the "+N" sheet of rin.trades's sale list "spares"
- **THEN** the objekt view offers "Buy for {price}" or "Name your price", asking from "spares"

#### Scenario: Want strip
- **WHEN** a user opens an objekt from the WANT strip of another person's post
- **THEN** the objekt view shows no Make offer for this objekt

#### Scenario: Own post, closed or no profile
- **WHEN** the objekt comes from the viewer's own post, from a row that shows "Not taking messages", or from a post of a person with no linked Cosmo profile
- **THEN** the objekt view shows no Make offer for this objekt

#### Scenario: Near match
- **WHEN** the objekt is a near match on that strip
- **THEN** the objekt view shows the near match's line with its own Make offer with it, and no second line

#### Scenario: Signed out
- **WHEN** a signed-out visitor activates Make offer for this objekt
- **THEN** they are asked to sign in, as the row's Make offer asks, and no builder opens

