# Offers and the trade page

## Trade page

A new trade state starts in the pure modules (`next-step.ts`, `exchange.ts`, `trade-clock.ts`, beside their tests), then `next-step-banner.tsx` maps it to copy worded in `next-step-text.ts`. The phone bar reads the same `primary`. The exchange draws both sides unvirtualised at every width, up to twice `OFFER_SIDE_LIMIT` tiles, as do the builder's sides: virtualise them before the limit rises.

## Held offer actions

Decline and Withdraw wait `HOLD_MS` in `stores/offer-holds.ts`, so the hold outlives the card. The lopsided-offer confirmation (`lopsided.ts`) is the browser's alone: the server accepts either way.

## Offer builder

Make offer and Counter are the page `routes/(container)/trade/@{$handle}/offer.tsx`, reached only through `offerLink` (`features/offers/offer-link.ts`). Make offer links take `preload={false}`: each preload spends the feed's rate limit.

Layout lives in `builder/layout.tsx`. The matches line is one `role="status"` node mounted from the first frame to the leaving, so a screen reader hears every change in one place. Post choice and give rules: `builder/post-choice.ts` (tested) and the `web-trade-offers` spec.

The any control's top is `anyTop` (`quantity.ts`) in the picker and the builder alike, so the picker never offers a count the form blocks.

Every price reader goes through `askOf` (`asking-total.ts`). The form hands the post's prices to the picker through `PickerRules.post.prices`; a second observer of the whole-list query would refetch it once stale. The server never sees prices.

Leaving goes through `useBlocker` on `holdsDraft`. The control that opened the page takes focus back through the one-shot opener in `features/offers/return-focus.ts`.
