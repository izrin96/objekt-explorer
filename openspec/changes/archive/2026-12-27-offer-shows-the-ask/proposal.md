# Proposal

## Why

A trade ratio is a label today. "They ask 2 for this" shows on an objekt under You get and is dropped when the offer is sent. A sender who picks three objekts at 1:2, 1:2 and no ratio must work out "5" alone, and nothing says so when they give 1. The person who receives the offer sees no number either. On a sale post the seller must look up their own prices to know whether the money meets them, and 315 of 647 sale posts hold over 50 objekts.

## What Changes

- **The builder does the sum.** Under You get: "They ask 5 for these. You give 2." With a top-up: "You give 2 and a top-up."
- **The want side too.** When only the objekts you give carry a ratio, a line under You give reads "They'd give 3 for these. You ask for 1." The want ratio shows in the builder for the first time.
- **The recipient sees the comparison** on the offer card: "You asked 5, they give 2". On a sale post: "Matches your price", "$2.00 below your price of $12.00", or "2 of 5 had no single price".
- **The number is kept as it was at Send.** The server works it out and stores it on the offer, so a later edit to the post does not change the card.
- **Fix: picks that lose their ratio chip.** An objekt picked by "Make offer for this objekt" on a list that hides serials now shows its chip. An any-serial pick whose copies ask different ratios stops showing the first one's.

It informs and never blocks, on open and closed posts alike, in a neutral tone.

Routes: `/trade/@{handle}/offer` (builder) and `/messages/$id` (offer card).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: "Ratio hint in the builder" changes. New requirements cover the two builder lines, what an offer stores, and the recipient's line.

## Impact

- Database: one additive migration, four nullable columns on `offer`. It runs before the web deploy.
- API: `offer.create` stores the numbers; `offer.candidates` and the offer card gain optional fields. No change to `/api/v1`.
- Web: the builder, the offer card, its accept confirmation, and strings in English, Korean and Japanese.
- Ships after `buy-on-sale-posts`. `trade-sets` plugs into the same sum.

## Non-goals

- Refusing, warning about or marking an offer below the ask.
- Filling You give to meet the number.
- Matching, ranking, alerts and Trade tiles: they never read a ratio.
- The trade page, My trades, notifications and the sender's own card.
- The want-side number on the recipient's card (design.md, Open Questions).
- Discord text, the CSV export and the changelog, which stay as they are.

### Next steps for ratios, not in this change

119 posts on Trade write a ratio in their text; 163 use the field. What the field cannot say, commonest first:

1. **Both directions.** "3:1 me:you" on a Have post, or 1:3 on Want ("sco : cc fco (1:3)").
2. **Above 5.** "20:1".
3. **A pair.** "8:3", "4:4 or 8:8". A set in `trade-sets` covers part of this.
