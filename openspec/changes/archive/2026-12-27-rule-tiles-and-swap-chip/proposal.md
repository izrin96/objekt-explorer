# Proposal

## Why

A want list made only of rules reads "105 can match" and, right under it, "This list has no objekts yet": 41 of the 135 ordinary rule lists on Trade are such lists (local copy of production, 2026-12-18). The rules above it name a rule differently from Trade, without its cards, and 12 of them take 746 px before the first filter. On Trade, one row can print "9 you have" three times and then "of 1", and "You can swap N" doesn't say which post it is about.

## What Changes

**List page** (`/list/<slug>` and `/@<nickname>/list/<slug>`)

- Rules show as Trade's stacks of cards, with Trade's names, in columns. The outer collapse goes. Eight show first, then "Show all N rules". Choosing a rule opens its objekts under it.
- The heading counts the rules only. Its "can match" sum counted an objekt two rules want twice.
- A list of rules only never says it is empty and shows no filter controls. A single rule there starts open.
- Show my matches counts what the rules want too, and marks the rules that match.

**Trade rows** (`/trade`, `/trade/for-you`, `/trade/@<handle>` and its post pages)

- "You can swap N" sits on the post it comes from, and that post comes first, so Message and Make offer on the row are about it.
- The match chips take the page's text colour, like the ring on a matched card. Indigo stays for a moving trade, green for success.
- "both through your rules" leaves the chip; the count's popover names the rules already.
- A rule's "N you have" gives way to the rule's own total when the strip shows the same number.
- "of N" counts what the rules want, so it no longer reads less than the matches beside it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: the Rules strip, a rule's tile and its objekts, lists of rules only, and Show my matches on rules.
- `web-trade-browse`: where the swap chip sits, the order of posts in a row, match colours, and two counts on a strip.
- `web-trade-for-you`: the swap chip no longer mentions rules.

## Non-goals

- What matches, any count's own rules, and the pooled "They have" and "You have" totals stay as they are.
- Sets. `trade-sets` puts them on have and sale lists, rules live on want lists, so no list has both.
- The rule dialogs, rule sheets, "via rule" lines, the Discord format and the CSV keep the full wording.
- The green line in the offer builder and the marks in the matching help.

## Impact

- `packages/api`: `lib/trade-feed.ts`, `services/trade/feed/sides.ts`. `trade.listMatches` gains fields and loses none. No migration, no worker change.
- `apps/web`: `features/list/` (the strip, the list view), `features/trade/` (the row, the strip, the rule tile), three message files, `DESIGN.md`.
- **Order:** built on `main` after `trade-sets` merges, because both change `list-view.tsx`, `post-side-strip.tsx` and `trade-feed.ts`. Archived after `rule-card-stack`, whose requirements it edits.
