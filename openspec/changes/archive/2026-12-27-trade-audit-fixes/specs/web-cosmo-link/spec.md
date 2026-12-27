# Spec Delta

## ADDED Requirements

### Requirement: Way back after linking
When the link steps were opened because an action needed a linked profile (Make offer, Buy or Message), Success SHALL offer first a way back to the page the action was on, beside the links it offers now. The way back SHALL lead only to a page of this site. Going back SHALL not repeat the action.

#### Scenario: Linked to buy
- **WHEN** a person with no linked profile activates "Buy for $6.00" on rin.trades's post, opens the link steps from the message, and links a profile
- **THEN** Success offers "Go back" first, it opens rin.trades's post, and "Buy for $6.00" then opens the offer page

#### Scenario: Opened from Account
- **WHEN** a person opens the link steps from `/account/profiles`
- **THEN** Success offers only the links it offers now

#### Scenario: A way back to another site
- **WHEN** a link to the link steps names an address on another site as the way back
- **THEN** Success offers no way back
