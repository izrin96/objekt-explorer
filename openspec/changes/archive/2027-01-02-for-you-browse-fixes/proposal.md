# Proposal

## Why

Four faults on Trade from the UI audit of 2027-01-01 (B5 to B8). Each was checked against `main` at `f93dc082d`: the code behind all four is unchanged, so all four still stand.

- **For you jumps.** At 1280 px in English, the number on Can swap arrives after the list, pushes the greyed Reset filter onto a line of its own, and moves the whole list down 36 px. A press on Make offer at that moment can land on something else.
- **A change looks as if nothing happened.** After Can swap or a filter, the old rows only go dim. There is no spinner, a screen reader hears nothing, and the dim rows can still be pressed.
- **For you opens blank.** By link or reload, the server waits for the feed before it sends anything, so the tab stays empty. From the tabs, the page and its grey rows show at once.
- **Posts not on Trade can't be folded away.** On Browse they always stand open above the list. With six of them on a phone, the first trader is more than a screen down, and Hide on Your posts doesn't touch them.

## What Changes

On `/trade/for-you`:

- Opened by link or reload, the page shows its tabs, filters and grey rows at once; the list follows when it is ready.
- Can swap holds room for its number, so the list stays still when the number arrives.

On `/trade/for-you` and `/trade`:

- Reset filter shows only while there is a filter to reset.
- While a change loads, a small spinner stands over the dim rows, a screen reader hears that it is loading, and the old rows can't be pressed.

On `/trade`:

- Show / Hide on Your posts also folds the posts not on Trade, and the line counts them: "6 not on Trade".
- Posts not on Trade don't open the fold by themselves. With nothing on Trade at all, the fold starts open.

No migration. Only the web is deployed.

## Non-goals

- The speed of the For you read itself. The page arrives sooner; the list doesn't.
- Browse's own first load: its server still waits for the list.
- Reset filter on Objekts, Activity and the other pages: it stays there, greyed while there is nothing to reset.
- The help on Browse, the words for nobody to swap with, and where focus starts in the "+N" sheet (B9 to B11), and the open questions Q1 to Q5.
- A new look: the redesign is paused.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: when Reset filter shows, how For you opens, the room held for the Can swap number, what shows while a changed list loads, and what Your posts folds and counts.

## Impact

`apps/web` only: `features/trade/` (`browse-loader.ts`, `browse-view.tsx`, `browse-feed.tsx`, `browse-filters.tsx`, `matching-controls.tsx`, `my-posts.tsx`, `my-posts-summary.ts`, and the new `cut-feed.ts`), `router.tsx` (how a streamed read that fails reaches the browser), `bun-server/compress.ts` (every page's HTML is compressed piece by piece), `docs/trade.md`, and one new line in each of the three message files.
