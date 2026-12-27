# Proposal

## Why

The design pass of 2026-12-24 found seven small faults on the Trade screens. The one that costs most: a buyer's only instruction on the trade page is in the same grey as the text around it.

## What Changes

- **Payment line** (`/trade/mine/$tradeId`): in the main text colour, on Your turn and Their turn. The money line of a cancelled trade follows, since it uses the same slot.
- **Labels** (Trade, offer cards, post cards in chat): "Have", "Want", "Sale", "One way", "Can swap", "You give" in normal case and spacing, not capitals. The matching help's headings follow.
- **New post** (`/trade`, `/trade/for-you`): the button above the feed gets the plus icon the other New post buttons have.
- **My trades** (`/trade/mine`): an empty group shows 0 beside its heading, and no "Nothing here right now."
- **New post page** (`/trade/new`): no "What do you want to do?" under the post types before one is picked.
- **Reset filter** (`/trade`, `/trade/for-you`): last on the filter row, not between Type and Post type.
- **"Copied!"** (whole site): "Copied", in en, ko and ja.

## Non-goals

- Capitals outside Trade: table headers and the notification bell's sections.
- The order of filters on other pages.
- Currency codes, which stay in capitals.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: how labels are written, and where Reset sits.
- `web-chat`: how the labels of a post card and an offer card are written.

The other five change no requirement.

## Impact

`apps/web` only: `features/trade/`, `features/offers/`, `features/chat/thread/post-card-message.tsx` and the strings. No API, database or worker change.
