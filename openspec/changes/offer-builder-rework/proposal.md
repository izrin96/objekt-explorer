# Proposal

## Why

A first 1 for 1 offer on a phone takes 8 presses, mostly opening and closing picker sheets. The builder drops the post's name and its owner's text, and says the ratio only as "Any 2 for 1 of yours." under a side.

## What Changes

First group:

- **You get comes before You give** in the builder, on the offer card in Messages and on the trade page with its phone tabs.
- **The post speaks at the top of the builder**: its name, its ratio from the sender's view ("Give at least 2 for each 1 you get"), and its owner's text on one line with More.
- **The post says its ratio in words** beside "2:1", on a phone too.
- **Less said twice**: the sum under You get goes while the line above Send says what is missing. On a post with no ratio the page says "You give nothing yet." and Send stays on.
- **Three bugs**: "Filters 1" with no filter set, nothing read out when picks change or Send goes off, focus lost when Send is refused.

Second group:

- **Both sides' objekts are in the page.** No Add button, no picker sheet; a press on a tile picks it.
- **Your offer** holds both sides' picks, money, note, addresses and Send. From `lg` up it stands to the left of both lists. Below, two tabs show one list at a time, with Send in view and Your offer one press away.
- **You give shows what they want first**, then everything else the sender holds. This replaces "Only what they want". A closed post shows only the first part.
- **Clear and Undo** for a side replace the picker's Cancel.
- **"Only extras"** in You give and in the composer's Add objekts: only collections held two or more times. It was step 3 of `picker-own-filters`.

Routes: `/trade/@<handle>/offer`, `/trade/new`, `/messages/$id`, `/trade/mine/$tradeId`; for the ratio words `/trade`, `/trade/for-you`, and the person and post pages.

## Non-goals

- What may be sent or is refused, and which ratio is enforced.
- The order of Have and Want on a post, and of the sides in the composer.
- "What I want first" in You get. "Only what I want" stays a switch.
- The post's own name on a sent offer's card.
- Search on the server, and keeping a draft after leaving.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the builder's layout, pickers, picks, ratio words and announcements.
- `web-chat`: the order of the sides on an offer card.
- `web-verified-trades`: the order of the sides and the phone tabs.
- `web-trade-browse`: the ratio in words on a post, the post's name under Offer on, and Only extras in Add objekts.
- `web-trade-near-matches`, `web-want-versions`: where near tags and wanted versions show, now that the switch is gone.

## Impact

- **Open changes.** `picker-own-filters` can be archived with steps 1 and 2. `trade-row-hints` and `report-help-and-reporter-note` change other requirements.
- `packages/api`: two optional fields on the builder's posts (`name`, `text`), an optional list order, and `extrasOnly` on two reads. No migration, no new endpoint.
- `apps/web`: `features/offers/`, the shared grid and picker filter bar, the Trade row, and messages in three languages. Two picker files go (design.md, Decision 14). One merge, one web deploy.
- **Server load**: You get needs no new read. You give adds up to two for each opening from `lg` up, and only on its tab below (design.md, Decision 2).
- People used to today's order may misread a card, so the changelog names the swap.
