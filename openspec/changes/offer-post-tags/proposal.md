# Proposal

## Why

On Trade every post carries WTS, WTT or WTB. The offer page drops them: Offer on marks each post by the type of its lead list (Have, Want, Sale), so a buyer who saw WTS and WTT on a post has to work out that it is the "Sale" one. When the partner has one post, and on the offer card in chat, there is no mark at all. 438 of the 881 people with a post on Trade have two or more to choose from (production, 2026-12-24).

## What Changes

- **Offer on's choices** read as posts read on Trade: tags, number, name, as "WTT #P-017 Sullin Wishlist". The Have, Want and Sale badges go from this menu.
- **Offer on when closed,** and the line "Offer on {post}" that stands in for it with one post, carry the tags before the name.
- **The offer card and the offer page** carry them on their "Offer on {post}" line, for both people. The tags follow the post as its owner edits it, as the name does already.
- **A post that is off Trade or gone** shows its name alone, as now.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: how the post an offer is on is marked, in Offer on and on a sent offer.

## Non-goals

- Pickers where a list is chosen, not a post, keep Have, Want, Sale and General: You give's List, Compare, Attach objekt.
- A named post still reads by its number in Offer on and on the card, not by its name. That is a choice `web-trade-browse` records ("Offer on keeps the label").
- What the offer page calls a Buy post. It says so of every post led by a want list, also one open to swaps only, and 53 of the 218 such posts were tagged WTT alone. Those now read WTT in Offer on above a line calling them a Buy post. The words are wrong today too; the Want badge only hid it. That is audit item B2.
- Which tags a post gets, and the order of the choices.
- The buttons and hints that name the post in words: "Add from {post}", "Not on {post}".

## Impact

- **Routes:** `/trade/@handle/offer` and `/messages/<conversation>`, wherever an offer card shows.
- **API:** two added fields on each of the partner's posts an offer can be on (tags, number) and one on an offer's post (tags). Nothing is removed or renamed.
- **Load:** the added columns come from rows both reads already join. No added query, no migration, no worker change.
- **Languages:** no new words. "Offer on {post}" keeps each language's word order.
- **Order:** built on top of `trade-sets`. The two change different requirements, so either can be archived first.
