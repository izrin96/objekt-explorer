# Proposal

## Why

In a grid, a reprint (RS) differs from an original only by a small chip, which is easy to miss among many cards. Only the drawer's large card has the rainbow look, so a visitor has to open each card to see it.

## What Changes

- Every card that shows the RS chip also has the drawer's thin rainbow rim, standing still. This holds wherever the shared card shows: profiles, lists, pickers, offers, chat and Trade. A set that shows RS has the rim on each objekt it draws.
- A stack or set that shows no RS chip gets no rim. The chip stays on every card that has it today.
- A card at least 96 px wide, which is every grid and picker tile at the usual column counts, also shows 16 small twinkling stars while a mouse is over it or it has visible keyboard focus. They fade in and out, keep clear of the card's marks and controls, and never take a click.
- Smaller cards (the strips on Trade, the thumbnails in chat, offers and dialogs) have the rim only. So does touch, which has no hover.
- With reduced motion the stars appear and rest in place.
- The drawer does not change.

Routes: every route that shows objekt cards. The main ones are `/@$nickname` and its lists, `/list/$slug`, `/trade` and its pages, the offer builder and `/messages`.

## Non-goals

- Any change to which copies count as reprints, or to where the chip shows.
- A rim on small pictures that aren't objekt cards: rule tiles, table rows and the pictures beside a name.
- The glow, the sheen, the dust or the stars around the card outside the drawer.
- New text, a setting to turn the look off, or a changelog entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-reprints`: the rim shows on every card with the chip, and stars show on hover or keyboard focus. The drawer's own look stays as it is.

## Impact

- `apps/web`: `features/objekt/objekt-card.tsx`, `reprint-glow.tsx`, `features/list/set-face.tsx`, the `.reprint-*` styles in `styles/app.css`, and `DESIGN.md`.
- No migration, and no change to the API, worker or indexer. Web deploy only.
