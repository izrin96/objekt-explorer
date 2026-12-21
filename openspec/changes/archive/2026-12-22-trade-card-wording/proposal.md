# Proposal

## Why

Two lines on the Trade card read as jargon or as the wrong thing. The person header says "13 lists", while the row shows posts and the button below it says "Show 1 more post"; a post-only side also counts as a list the owner never named. And a Sell post with no want list says "Takes no objekts in offers, only a top-up": "top-up" is the offer builder's term, and a buyer reading the card only needs to know the seller wants money, not objekts.

## What Changes

- The person header counts the person's posts ("13 posts", "1 post") instead of their lists. The count is every post the row holds under the current filters, so it does not change when the post page shows one post and "Show N more" holds the rest back. Browse, For you, the person page and the post page draw the same header, so all four change together.
- The line for a closed post with no want list reads "Takes money only, no objekts in offers" (en), in place of "Takes no objekts in offers, only a top-up", with ko and ja reworded the same way. The rule is unchanged. The line shows on the post block (Trade rows, person page, post page) and in Your posts, through one message key.
- Message keys: `trade_person_lists` and `trade_person_lists_one` become `trade_person_posts` and `trade_person_posts_one` in en, ko and ja. `trade_offer_rule_top_up_only` keeps its key and changes its text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: "Trade card" counts posts, not lists, in the header and in three scenarios.

## Non-goals

- "Top-up" stays in the offer builder and the offers specs, where it is the term for money added to an offer. The composer preview sentence (`trade_composer_offer_rule_top_up_only`) is reworded to match the card: "This post will take money only, no objekts in offers."
- The rule "Offer rule shown on a post" and "Offer rule in Your posts" are only in the unarchived change `post-offer-rules`, not in `openspec/specs/`. This change does not edit that change's files and carries no delta for them; the new wording is recorded in design.md for its archive to pick up.
- Discord format output, the CSV export and the changelog, which stay English and are untouched. Neither string feeds them.

## Impact

`apps/web/messages/{en,ko,ja}.json`, `apps/web/src/features/trade/person-row-view.tsx`. No API or schema change: the feed already sends every kept post of a person.
