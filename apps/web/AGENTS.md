# web

A new shared export in `components/shared/`, `hooks/` or `lib/` opens with a one-line doc comment, which is what the next search for a helper finds.

The CDN keeps an answer of `GET /api/v1/collections/{slug}/holders` for up to 90 minutes and gives it to everyone whose request has no cookie (`lib/server/holders-cache-rules.ts`). Nothing in that answer may depend on the caller except through a cookie.

## Feature docs

- Changing `features/trade/`, `routes/(container)/trade/` or `features/list/ratio-chip.tsx`: read `docs/trade.md`.
- Changing `features/offers/`, `stores/offer-holds.ts` or the offer route: read `docs/offers.md`.
- Changing `features/chat/` or `stores/chat-draft.ts`: read `docs/chat.md`.
- Changing how a screen looks: read `DESIGN.md`.
- Updating a vendored `src/components/ui/*` file: read `src/components/ui/README.md`.
