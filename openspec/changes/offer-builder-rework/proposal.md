# Proposal

## Why

Each side of the offer builder says the same thing in an Add button and in a box below it. The builder drops the post's name and its owner's text, and says the ratio only as "Any 2 for 1 of yours." under a side. A post on Trade shows its ratio as digits alone, "2:1". You give stands before You get, though people come for what they get.

## What Changes

- **You get comes before You give** in the builder, on the offer card in Messages, on the trade page with its phone tabs, and in one-line summaries.
- **The post speaks at the top of the builder**: its name, its ratio from the sender's view ("Give at least 2 for each 1 you get"), and its owner's text on one line with More.
- **The post says its ratio in words** beside "2:1", on a phone too.
- **Less said twice**: the sum under You get goes while the line above Send says what is missing. The line that another post takes a separate offer goes, and so does the one about on-chain ownership. On a post with no ratio the page says "You give nothing yet." and Send stays on.
- **One add spot per side.** The dashed box of an empty side is the button that adds. A side with picks has a plus tile instead. "Nothing yet." goes.
- **A side that can't be used is one line**: its heading and why.
- **Receive at** moves from You get to Sending as.
- **The count beside a side is the number alone**, and reads "180 of 200" from 180 up.
- **"Show all my objekts"** replaces "Turn off" in You give's picker when "Only what they want" leaves it empty.
- **Three bugs**: "Filters 1" with no filter set, nothing read out when picks change or Send goes off, focus lost when Send is refused.

The picker sheets otherwise stay as they are.

Routes: `/trade/@<handle>/offer`, `/trade/new`, `/messages/$id`, `/trade/mine`, `/trade/mine/$tradeId`; for the ratio words `/trade`, `/trade/for-you`, and the person and post pages.

## Non-goals

- Both sides' objekts in the page (design.md, Decision 1).
- "Only extras" and the pickers' own filters: `picker-own-filters`.
- What may be sent or is refused, and which ratio is enforced.
- The order of Have and Want on a post, and of the sides in the composer.
- The post's own name on a sent offer's card.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the order of the sides, the head of the builder, the ratio words, the lines about the ask, announcements and focus, where a side adds, a side that can't be used, its count, Receive at, and one button in You give's empty picker.
- `web-chat`, `web-verified-trades`, `web-reprints`: You get first on cards, trades and summaries.
- `web-trade-browse`: the ratio in words on a post, and the post's name under Offer on.

## Impact

- **Open changes.** None changes the same requirement. This one can be archived before or after `picker-own-filters`.
- `packages/api`: two optional fields on the builder's posts, `name` and `text`, read by the query that runs today; `suggestOffer` also reads the matched post by its id, for its name. No migration, no new endpoint.
- `apps/web`: `features/offers/`, the Trade row, and messages in three languages. One merge, one web deploy.
- People used to today's order may misread a card, so the changelog names the swap.
