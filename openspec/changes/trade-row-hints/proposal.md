# Proposal

## Why

A narrowed post shows only its related objekts, and the only hint of the rest is a small "of 27", so a strip can read as the person's whole list.

## What Changes

- **"See all 27"** replaces "of N" on a narrowed strip. It opens the side's sheet on its All tab, and the number is what that tab counts: loose collections, copies stacked, plus sets.
- **A side with no related objekt** opens the sheet too, in place of the list page.
- The API's feed sides carry that number as `allCount`.

## Non-goals

- Changing which posts match, their order or their counts.
- Showing unrelated objekts on the strip.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: Filters, Trade card, Total of a list with rules (removed).
