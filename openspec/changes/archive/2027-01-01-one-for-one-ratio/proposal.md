# Proposal

## Why

An owner who types the ratio 1 for 1 means "give me at least one for each", but the site reads 1 and 1 as no ratio: the post shows no badge, and an offer of 1 for 5 is sent. Every other ratio has been enforced since 2026-12-31, so 1 for 1, the plainest deal, is the only one an owner can't ask for.

## What Changes

- **BREAKING** for owners: Add ratio, saved with 1 and 1, gives the post the ratio 1 for 1. Until now it meant no ratio.
- **BREAKING** for senders: a new offer on such a post must give at least one objekt for each it asks for. All else is as for any ratio: an objekt's own ratio and a set's number win, a top-up the sender pays gets through, counters and fixes are treated as now, and an unclear sum never blocks.
- The post shows the badge "1:1", and the composer's line under the ratio shows at 1 and 1 too.
- No ratio added, or Remove ratio: no ratio and no block, as today.
- Every post that holds 1 and 1 today (229 on 2026-12-31) stays without a ratio until its owner sets one. A save from a tab opened before this change never gives a post the ratio 1 for 1.

## Non-goals

- Restricting posts with no ratio, or filling in 1 for 1 for anyone.
- Telling the owners of the 229 posts, or guessing which of them typed 1 and 1.
- A new rule for when the line under You get shows.
- Any change to matching, ranking, counts, alerts, the Discord format or the CSV export.
- A list's "Ratio for all" of 1, which stays none.
- A minimum top-up.

## Routes

- `/trade/new` and Edit post: the composer.
- `/trade`, a person's page and a post's page: the badge.
- `/trade/@{handle}/offer`: the offer page.
- `/messages`: the recipient's card.
- `/list/{slug}` and its Edit form: the post's ratio in words.
- `/api/v1/trade/people`, `/api/v1/trade/person` and `/api/v1/lists/{slug}`: `{ give: 1, get: 1 }` where they carry a post's ratio.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: 1 and 1 is a ratio; what the composer says and saves; which posts have none.
- `web-trade-offers`: offers on a post at 1 for 1 must meet it; on one saved without a ratio they need not.
- `web-lists`: an objekt's own 1 beside a post at 1 for 1, and a scenario of Set label that said a 1:1 ratio shows no chip.
- `api-openapi`: a post's ratio can be 1 for 1.

## Impact

- `packages/db`: one check on `trade_post` is widened, by one migration. No new column, and no row is rewritten.
- `packages/api`: `schemas/trade-ratio.ts`, `schemas/trade.ts` (one optional field of `savePost`), `lib/trade-post-save.ts`.
- `apps/web`: `features/trade/composer/` (`ratio-line.ts`, `ratio-line-item.tsx`).
- Docs of both packages. No message changes, and no worker deploy.
- Open changes: none touches the same requirements. `picker-own-filters` and `trade-row-hints` change others in `web-trade-browse`, `picker-own-filters` in `web-trade-offers`, `social-cards` in `web-lists`, and `limit-scraper-reads`, `collection-list-edge-cache` and `market-by-version` in `api-openapi`.
