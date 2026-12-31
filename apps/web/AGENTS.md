# web

A new shared export in `components/shared/`, `hooks/` or `lib/` opens with a one-line doc comment, which is what the next search for a helper finds.

## Feature docs

- Changing `features/trade/`, `routes/(container)/trade/`, `features/list/{number-sentence,ratio-chip,ratio-field,ratio-text,want-tiles,use-list-entry-actions}`, or sets on a list (`features/list/{set-*,list-sets,split-sets,use-list-entries,fix-sets-dialog,ungroup-*}`): read `docs/trade.md`.
- Changing `features/offers/`, `stores/offer-holds.ts` or the offer route: read `docs/offers.md`.
- Changing `features/chat/` or `stores/chat-draft.ts`: read `docs/chat.md`.
- Changing how a screen looks: read `DESIGN.md`.
- Updating a vendored `src/components/ui/*` file: read `src/components/ui/README.md`.

## Thumbnails

Draw an objekt thumbnail with `thumbnailProps` (`features/objekt/thumbnail-props.ts`), spread ahead of the other props. An eager image can't use `sizes="auto"`. Keep `min()` out of `sizes`: Safari 18 skips the entry.
