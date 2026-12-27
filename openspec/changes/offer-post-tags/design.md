# Design

## Context

See `proposal.md` for why. What shapes the approach:

- `postChoices` (`packages/api/src/services/offer/picker/theirs.ts`) reads the partner's posts from `trade_post` joined to the lead list. It returns the row's id, lead, want, `buy` and `openToOffers`. The builder joins that to its two list reads in `postChoicesOf` (`features/offers/builder/post-choice.ts`) and draws each choice with `listOption`, which is the type badge.
- `fetchOffers` (`services/offer/view.ts`) already joins the offer's post row (`op`) and the list that leads it, or the list the offer was sent on once the row is gone (`pl`).
- `tagsOf` (`schemas/trade-post.ts`) decides a post's tags. `postFromRow` (`lib/trade-posts.ts`) is how a `trade_post` row becomes a post: it reads each side's Trade state and Open to from the row, and it splits a row whose sale list takes no swaps and which also holds a want list into two posts. Chat's post cards go through it.
- `TagBadges` (`features/list/tag-label.tsx`) draws the tags everywhere else, with the long words for a screen reader.
- `rich` (`components/shared/rich-message.tsx`) puts elements into a translated sentence and keeps its word order.

## Goals / Non-Goals

**Goals:**

- One rule for tags. The offer reads must not hold a second copy of it.
- No added query on either read.

**Non-Goals:**

- Changing `listOption` or `ListLabel`, which the list pickers keep.

## Decisions

### 1. The server sends the tags

`PartnerPost` gains `tags` and `number`, and `OfferView`'s `post` gains `tags`. The builder cannot work the tags out itself: it knows the lead list's type, but not whether a sale takes swaps or how a want side is open.

All three are optional, like the other fields added to these shapes after release, so a page on a new build that is answered by an old one shows the name alone.

### 2. The tags come from `postFromRow`, not from new SQL

A pure `leadPostTags(row, leadType)` in `lib/trade-posts.ts` builds the row's sides on Trade as bare lists, passes them to `postFromRow` and returns the tags of the post the lead anchors, or none when the lead is off Trade. Both reads select the row's own columns and call it.

Rejected: a SQL twin like `TAG_WHERE`, which would be a third copy of the rule to keep in step. Rejected too: calling `tagsOf` straight on the row, which gets the split row wrong. Such a sale would carry the WTB of a want list that Trade shows as a post of its own.

A want list on Trade counts even when it is empty, because the feed counts it.

### 3. One component names the post

`OfferPostName` in `features/offers/` draws `TagBadges`, then the label when it is asked for, then the name, which is cut at the end when there is no room. The menu row, the closed control, the builder's line and the card all use it. `rich` places it in `offer_on_post`, so the message files do not change.

The label is left out where the list is already named by it (`namedByLabel`), so a post made without lists reads `#P-007` once.

The label shows in the menu alone. That is where posts are told apart, and one list can lead two of them. The other three places name one post already chosen, on a line that has to fit a chat card.

### 4. The closed control

`SingleSelect` shows the picked option's `text` when closed. An option gains an optional `closedLabel`, the node to show in its place. `text` stays the plain name, which is what typing in the open menu searches.

Rejected: showing `label` when closed, which would put the number there and change the other controls that use `showValue`.

## Risks / Trade-offs

- [A post led by a want list open to swaps reads WTT while the line under You get calls it a Buy post] → Known and left for audit item B2, which changes those words. The tag is the one that is right.
- [Three tags and a long name do not fit a phone] → The name gives way, never the tags. Checked at 390 px with a name longer than the row; a list name can hold 256 characters.
- [Someone blocked by the post's owner, or an owner barred from trading: Trade hides the post, but an offer already sent on it keeps its tags] → Accepted. The card already names the post to its two parties, the tags add only how it is open, and a check would need the blocks read for every offer in a conversation. The builder is closed in both cases.
- [The card's tags can be older than the post] → They are read with the offer, like the name beside them. The next load corrects both.

## Migration Plan

One web deploy, no migration and no worker rebuild. Going back is the previous web image: the added fields are optional, so nothing else reads them.
