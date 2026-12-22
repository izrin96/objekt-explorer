# Proposal

## Why

Someone completing grids needs several copies of one collection. Today they want one, wait for a trade, then add it again by hand (`design/backlog.md`, "Want more than one copy of a collection", reported 2026-12-22). The composer refuses the second copy, and one delivered copy removes every hand-added entry of its collection.

## What Changes

- A want list holds a **want count** for each collection added by hand, 1 to 20.
- **Set count** joins Set ratio in the entry actions of a want list: the list page, its select bar, and the composer's Wants. Adding a collection that is already on the list still skips it, and "Nothing to add" now names Set count.
- With "Remove objekts I get in a trade" on, each verified copy lowers the count by one. The collection leaves at zero. With the switch off the count stays, and the Set count dialog says so and offers the switch.
- On the trade page, the "still on your want list" line names the count. Remove takes the collection off. Always remove from this list, now worded Remove what I get in trades, turns the switch on and lowers the count by the copies that trade delivered.
- In the offer builder, the sender sees "They want 3" on gives past the count. The offer can still be sent, on a closed post too.
- A want list shows one tile per collection with its number, on the list page and in the composer. Its row on `/list` and the profile shows different collections. "Combine duplicates" leaves the want list page.
- No migration. A count is that many ordinary `list_entries` rows, which Trade tiles, the Discord text, the CSV and `/api/v1` already read as a quantity.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: the want count, Set count, the limit, one tile per collection, counts in copies, and what the received switch does.
- `web-verified-trades`: a received copy lowers the count; the trade page's line and its two actions.
- `web-trade-browse`: Set count and one tile per collection in the composer's Wants; the count on posts; matching unchanged.
- `web-trade-offers`: the builder's mark on copies past the count.

## Non-goals

- Refusing an offer because of a count. The closed-post check from `post-offer-rules` stays as it is.
- Counting copies in matching, Mutual, For you order, near matches or alerts. One collection stays one match.
- A count on a rule, or on have, sale and general lists.
- Lowering a count when an offer is accepted, or prefilling more than one copy of a match.
- A mark for the recipient. "Not on your wants" stays about the collection.
- Cleaning up the 1,311 collections (32 lists) that already hold several rows. They read as counts.
- Changing the Discord text or the CSV. Both stay English.

## Impact

- **Routes:** `/list/$slug`, `/@$nickname/list/$slug`, `/trade/new`, `/trade/@<handle>/offer`, the trade page, and every page with the Add to list dialog. Trade posts need no code.
- **Procedures:** new `list.setCount`. Optional new fields: `list.dropReceived` input `tradeId` and output `left`, `list.addToList` output `overLimit`, `offer.candidates` output `wantCounts`, `offer.trade` output `wantedOn[].count`.
- **API:** `services/list/{entries,received,copy,read}.ts`, `services/list/rules/`, `services/offer/picker/`, and two new pure modules.
- **Worker:** the trade verifier runs the new removal, so it deploys **before** the web. The old worker would delete a whole count on the first delivery.
- **Text:** about 18 strings in `en`, `ko` and `ja`. The switch's two descriptions stop saying to turn it off "when you want more than one".
