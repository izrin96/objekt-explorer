# Tasks

Built on top of `trade-sets`. "Checks pass" means lint, typecheck, test and build for the packages touched. Browser checks run on local data only.

## 1. The tags from the API

- [x] 1.1 Add `leadPostTags` to `lib/trade-posts.ts` (design, decision 2). Verify: `trade-posts.test.ts` covers a have list alone and paired; a pair that would also pay; a sale list with swaps off, with swaps on, and paired; a sale list with swaps off whose row also holds a want list (WTS alone); a want list open to swaps, to buying and to both; an empty want side on Trade; a lead off Trade (none). Each case equals what `postFromRow` gives that post. Checks pass for `api`.
- [x] 1.2 Give `PartnerPost` its `tags` and `number` in `postChoices`. Verify: a local read of a partner with a have, a sale and a want post returns the tags `/trade/@handle` shows for each, and the read runs as many queries as before. Checks pass for `api` and `web`.
- [x] 1.3 Give an offer's `post` its `tags` in `services/offer/view.ts` and `offerViewSchema`. Verify: local reads of an offer on a post on Trade, one on a post taken off Trade, one whose post is gone but whose list stays, and one on no post give the tags, none, none and no post; the query joins nothing new. Checks pass for `api` and `web`. Done 2026-12-27 with 1.2, read-only on the local copy: the tags of every choice of 932 partners and of the last 6,000 offers equal those Trade shows (7,186 compared, 0 differ); posts off Trade (331) or gone (123) have none.

## 2. The offer page

- [x] 2.1 Add `OfferPostName` and the option's `closedLabel` in `SingleSelect` (design, decisions 3 and 4). Use both for Offer on's choices and the closed control, carrying `tags` and `number` through `postChoicesOf`. Verify: `post-choice.test.ts` covers a choice with tags, one with none from an older server, and a Buy post; in the browser the menu reads as the scenarios Choices, Three tags, Post made without lists, Want post open to swaps and Closed say, typing "sp" in the open menu still finds "spares", and the other controls that use `showValue` look as before. Checks pass for `web`. Done 2026-12-27 in the browser on a throwaway local copy: every scenario reads as written, "sp" finds "spares", and the filter bars on Trade and the home page look as before. The look found the menu running past the right edge at 390 px; `SingleSelect`'s menu now stops at the screen's width.
- [x] 2.2 Use `OfferPostName` in the builder's single-post line. Verify: in the browser with a partner who has one post, in en, ko and ja; and with a partner whose only post is a Buy post. Checks pass for `web`. Done 2026-12-27, also in ko and ja. A partner whose only post is a Buy post took the line's name from the want list, which has no tags; the line now takes them from the post (`heldPost` in `form.tsx`), and reads WTB from that post's own Make offer.

## 3. The offer card

- [x] 3.1 Use `OfferPostName` in `offer-body.tsx`. Verify: in the browser as sender and as recipient, open and closed offers, in en, ko and ja; after the owner opens the post to swaps the card gains WTT on reload; after the post is taken off Trade it shows the name alone. Checks pass for `web`. Done 2026-12-27. At 390 px the status badge left a three-tag line no room: the name had no width, and in ja a tag lay over the words. The line now has a row of its own under the title and the badge.

## 4. The whole change

- [x] 4.1 Look at the offer page and the card at 1440 px and 390 px, in light and dark, with three tags and a list name longer than the row. Verify: no sideways scroll, the tags are whole, the name is cut, and a screen reader's tree reads "Want to trade" for WTT. Done 2026-12-27, and at 320 px. The name keeps 114 px on an English card at 390 px and 91 px on a Japanese one; at 320 px in ja, 21 px.
- [x] 4.2 `bun run check` and the web build pass, and `openspec validate offer-post-tags --strict` reports nothing but long descriptions. State whether `AGENTS.md` or `docs/offers.md` of `web` or `api` needs a line, and add it if so. Done 2026-12-27: check 27 of 27, web build passes, the validator reports one long requirement. `packages/api/docs/offers.md` says where the line's tags come from; no `AGENTS.md` needs a line.

## Workflow follow-up

- Deploy the web image. No migration and no worker rebuild.
- Archive in any order with `trade-sets`.
