# Spec Delta

## MODIFIED Requirements

### Requirement: Not on your wants label
On an offer card and the offer page, the recipient (never the sender) SHALL see "Not on your wants" on a You give item whose collection is on none of their want lists, shown on Trade or not, unless they asked for it in the offer being countered. A post's own want list while its side is off Trade SHALL not count (see `web-lists` A post's own lists). The label SHALL be information only and SHALL not block accept, decline or counter.

#### Scenario: Unwanted give labelled
- **WHEN** rin.trades opens an offer giving HyeRin 301Z #1203, which is on none of rin.trades's want lists, and SeoYeon 204Z #88, which is on "hunting"
- **THEN** #1203 reads "Not on your wants", #88 has no label, and rin.trades can still accept

#### Scenario: Counter gives what they asked for
- **WHEN** rin.trades asked for the user's JiWoo 108Z #88, which is on none of rin.trades's want lists, and the user counters, still giving #88
- **THEN** #88 has no "Not on your wants" label on rin.trades's side

#### Scenario: Sender sees no wants label
- **WHEN** the user who sent the offer opens it
- **THEN** no item reads "Not on your wants"

#### Scenario: Only on a post off Trade
- **WHEN** rin.trades opens an offer giving SeoYeon 204Z #88, which is only on the Wants of rin.trades's `#P-017`, and `#P-017` is off Trade or not yet posted
- **THEN** #88 reads "Not on your wants", and loses the label once `#P-017` is back on Trade
