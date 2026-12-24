# Spec Delta

## MODIFIED Requirements

### Requirement: Make offer from the Market tab
Each Market tab listing row that shows Message SHALL also offer Make offer, reading "Buy for {price}" with the price as the row shows it, in the seller's currency, or "Name your price" when the listing is QYOP, has no price or currency, or is priced at 0. It opens the offer builder addressed to the list's owner, with that objekt under You get. Other requirements call it Make offer.

#### Scenario: From a listing
- **WHEN** a user opens the menu of the #537 row of SeoYeon 204Z, listed at $6.00, and activates "Buy for $6.00"
- **THEN** the builder opens with SeoYeon 204Z #537 under You get and $6.00 in "You pay"

#### Scenario: No price on the listing
- **WHEN** the row reads QYOP, shows no price, or shows a price of 0
- **THEN** its menu offers "Name your price", and the builder opens with that copy and a blank amount

