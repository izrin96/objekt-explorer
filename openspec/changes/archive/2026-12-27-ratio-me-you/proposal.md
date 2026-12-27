# Proposal

## Why

A user about to post asked "is it me:you or you:me?", with a composer showing "Ratio for all 1:2" on Have and "Ratio for all 2:1" on Want. No screen says whose number comes first. That post also contradicts itself: it asks 2 for one of theirs, and gives 2 for one of the partner's. The flipped numbers look like one ratio seen from two sides, which may be why people fill in both.

Setting both is common. On 2026-12-27, 72 have-led posts on Trade used "Ratio for all", and 18 of them had it on both sides.

## What Changes

- In the composer, a "Ratio for all" that is set reads "Ratio for all 1:2 me:you". At 1:1 it stays "Ratio for all 1:1".
- Wherever an owner chooses a ratio, "me:you" shows beside the choices: the composer, Set ratio, Add rule, Edit rule and a list's Edit form.

It covers `/trade/new` and the list page.

## Non-goals

- The ratio chips. They stay "1:2" and "2:1", with their tooltips. Traders write ratios this way themselves, and words cover more of a small tile (design.md, Decision 1).
- Telling a visitor the order on Trade. The poster's side comes first there, and on a phone nothing says so. The offer page says it in words: "They ask 2 for this."
- A warning when a post has a "Ratio for all" on both sides. It waits until "me:you" has been live for two weeks (design.md, Decision 3).
- What a ratio means, its range of 2 to 5, and how it is stored. No existing post changes.
- "2 of mine for 1 of yours" set from the Have side, numbers above 5, and pairs such as 8:3. They stay in `design/backlog.md`, "Trade ratios the field cannot say".
- Enforcing a ratio.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: the ratio choices say whose number comes first.
- `web-trade-browse`: what the composer's Ratio for all button reads.

## Impact

- `apps/web/src/features/list/`: `ratio-picker.tsx`.
- `apps/web/src/features/trade/composer/`: `preview-entries.tsx`.
- `apps/web/messages/`: one new string in en, ko and ja. No string changes.
- No API, database or worker change.
