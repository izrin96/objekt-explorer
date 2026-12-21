# Proposal

## Why

Three small things on the Trade post card read badly. On a two-sided post at desktop width, the line "Open to other offers" sits under the Have column while the Want strip is far to the right. A rule tile that none of the viewer's objekts fit still says "0 you have", which is noise. And a thumbnail in a strip shows nothing on hover unless it carries a ratio.

## What Changes

- The offer rule line moves into the Want strip, under its tiles, when the post has a Want strip. Inside the strip it drops the "WANT ·" prefix, since the strip already says Want. A post with no Want strip keeps the line at post level, with its prefix, as today. The words are unchanged. This already matches `post-offer-rules` "Offer rule shown on a post", which puts the item on the Want, so it needs no delta.
- A rule tile shows "N you have" only when N is above zero. At zero the tile shows its label and members alone, unringed, as today. This changes `web-trade-browse` "Rule counts on a post".
- Every strip thumbnail has a hover title: the member and collection number (for example "SeoYeon C2 205Z"), followed by " · " and the ratio's wording when the tile has a ratio. This is a tooltip only. "Ratio on post tiles" asks for the worded ratio as the tile's tooltip, and the ratio is still there after the name; `whole-post-ratio` already modifies that requirement, so this change leaves it alone rather than collide.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: "Rule counts on a post" hides the count at zero.

## Non-goals

- New copy or message keys, in any locale.
- Changes to how rules are counted, ringed or listed.
- The person page header and Your posts. (The "+N" sheet draws the same rule tiles, so its tiles lose "0 you have" too, as "All of a list" requires: they keep the strip's counts.)
- Discord format output, the CSV export and the changelog, which stay English and are untouched.

## Impact

- `apps/web`: `features/trade/post-block.tsx`, `post-side.tsx`, `post-side-strip.tsx`, `rule-tile.tsx`, a new `strip-tile-title.ts` with its test, and `docs/trade.md`.
- No API, worker, schema or migration change.
