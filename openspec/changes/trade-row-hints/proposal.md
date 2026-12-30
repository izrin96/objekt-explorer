# Proposal

## Why

A trader has to guess how to read a post. The "?" holds four tables about how matching decides, not what is on screen. A narrowed post shows only its related objekts, and the only hint of the rest is a small "of 27", so a strip can read as the person's whole list.

## What Changes

- **"See all 27"** replaces "of N" on a narrowed strip. It opens the side's sheet on its All tab, and the number is what that tab counts: loose collections, copies stacked, plus sets. A side with a rule reads "See all".
- **The sheet shows every rule** of the side, whatever the filters.
- A narrowed strip's label and "+N" count stacks, as "See all N" does.
- **A side with no related objekt** opens the sheet too, in place of the list page.
- The API's feed sides carry that number as `allCount`, with `shownCount` and `hasRules`; the sheet's first page carries `rules`. All are added fields.
- **The "?" reads "How to read a post"**: a picture with numbered marks, the two halves of Can swap, and two folded parts.

## Non-goals

- Changing which posts match, their order or their counts.
- Showing unrelated objekts on the strip.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: Filters, Trade card, Total of a list with rules (removed), Matches and Compare with, Tag help (replaced by Help).
- `web-trade-near-matches`: Dashed ring in the matching help.
