# Proposal

## Why

The post composer sets one deal in two places, with the numbers flipped: "Ratio for all 1:2 me:you" on Has and "2:1 me:you" on Wants. Two people asked whose number comes first, and on 2026-12-27, 18 of the 72 have-led posts that used it had it on both sides. A ratio also stops at 1:5, too low for a high-value objekt, and can't say "any 3 for 1" at all.

## What Changes

- **One ratio per post, in words.** The composer gets one line, "Any [2] of mine for [1] of theirs", behind a quiet "Add ratio". On Trade the arrow between the sides carries it, "2 ⇄ 1" on a wide screen and "Any 2 for 1 of yours" on a phone, and tiles stop repeating it. The two "Ratio for all" buttons and the "me:you" label go.
- **One objekt or rule may differ.** "This one for [10] of theirs" replaces the post's ratio for that objekt; the two never multiply. The opened post names a single one ("Lynn 312Z #1 for 10 of yours") and says "Marked objekts have their own ratio" for more. Small tiles keep "1:10".
- **Up to 99**, typed in a number field. Numbers stay as typed; only 1 and 1 is no ratio.
- **In an offer**, picks that divide evenly get a sum ("These for 3 of yours. You give 2."); others show the post's ratio with no sum. An objekt the owner gives more for says so under You give. Still never enforced.
- **Sets** are their own deal and ignore the post's ratio.
- **Lists**: a list in a post points to the post for its ratio. A list in no post keeps "Ratio for all", in the same words.
- **Old posts**: one side set becomes the sentence, in a step the owner runs once the new web is live. Both sides set stay and read as today until the owner replaces them.
- The API's feed posts carry the ratio. An item of such a post carries only its own ratio, no longer its list's repeated on every tile.

## Non-goals

- Enforcing a ratio, or matching, counting, ranking or alerting by it.
- Options such as "B or C" for one objekt.
- Showing sets, or any ratio, in Market.
- A ratio on Sell and Buy posts, whose deal is money.
- Changing a set's label or the limit of its number (200).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: the composer's ratio line, how a post reads its ratio, chips on tiles, All objekts, Copy from a list, Edit post Save, rules in the preview.
- `web-lists`: the range, Ratio for all, Set ratio, rules, the list page, copies, CSV and import, sets.
- `web-trade-offers`: the sum under the picks, when no line shows, what an offer keeps and what its recipient reads.
- `api-openapi`: the feed post's `ratio`, and what an item's `ratio` means.

## Impact

- **Routes**: `/trade`, `/trade/new`, Edit post, person and post pages under `/trade/@{handle}`, the offer page, `/list` and list pages, `/api/v1/trade/people`, `/api/v1/trade/lists/{listId}/items`, `/api/v1/lists/{slug}`.
- **Database**: one migration. Two columns on `trade_post`, two on `offer`, wider checks on `lists`, `list_entries` and `list_rule`. Then a script fills old posts once.
- **Code**: `packages/db`, `packages/api`, `apps/web`. The worker app only holds the script; it reads no ratio.
- **Order**: all but the offer screens is built now. Those wait for step two of `name-cancelled-offer-objekt`, which changes them too. All goes live together.
- Discord output and share images show no ratio, as today.
