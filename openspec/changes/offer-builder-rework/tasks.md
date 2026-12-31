# Tasks

"Gate" is lint, typecheck, tests and build of the touched package. Production is off limits throughout: sends are tried with a throwaway local database, and the local server's production reads need the owner's word. "Three languages" is en, ko, ja. Every new or changed text is in design.md, Decision 8.

## 1. The post's name and text

- [x] 1.1 In `packages/api`, join a post's list texts in one helper, `postText`, add `name?` and `text?` to `PartnerPost`, and read both in `postChoices` (`services/offer/picker/theirs.ts`), as Decision 5 says. Verify: a test of the helper has one text, two different, two equal, none, and one that needs `normalizeUserText`; the Trade feed's tests pass unchanged; gate.
- [x] 1.2 Show the name under Offer on and in its choices, and the text on one line with More, in a new `builder/post-says.tsx`. Verify: at 390 and 1440 px in three languages, a post with no text takes no room, nine lines open and close with focus on the button, a web address is not a link, and a response without the two fields shows the list's name; gate.

## 2. The ratio in words

- [x] 2.1 Add the two sentences for the builder in `ask-text.ts` and show them under Offer on, from the post's ratio alone. Verify: `ask-text.test.ts` has 1 for 2, 2 for 1, 1 for 1, no ratio, a Sell post, a Buy post, a counter and no post; gate.
- [x] 2.2 Show `ratio_post` beside or under the badge in `trade-row.tsx`, `post-block.tsx` and `post-side.tsx`, read once by a screen reader, with the shorter ko and ja. Verify: at 390 and 1440 px in three languages a swap post is no taller than with the badge alone, "99:99" wraps under its badge, and the list page and side sheet still read well; gate.

## 3. You get first

- [x] 3.1 Put You get before You give in the builder, the offer card (open and collapsed) and the trade page with its phone tabs, which open on You get unless You give needs the viewer. Add the in and out marks to the card's labels. Verify: each scenario of the `web-chat` and `web-verified-trades` deltas at 390 and 1440 px, with Tab following the same order; tests that name the order are changed and no other; gate.

## 4. One sum, one line, three bugs

- [x] 4.1 Hide the line under You get while the line above Send says what is missing, drop "Any G for T of yours." there, and add "You give nothing yet." Take out `offer_builder_description`, `offer_ask_any` and `offer_rule_one_post`. Verify: `ask-text.test.ts` and `draft.test.ts` have each case of Decision 4, and in none do both lines show; no unused message is left; gate.
- [x] 4.2 Count only a chosen List in the Filters button of `offer-picker-grids.tsx`. Verify: no number with nothing set, 1 with one filter; gate.
- [x] 4.3 Add `builder/live-text.ts` and one always-mounted status region to the form. Verify: its test has a pick, several within a second, a hint that changes, typing an amount, and opening the page (silent); in the browser one pick writes the region once; gate. VoiceOver itself is the owner's check (After the deploy).
- [x] 4.4 Give focus back to Send in `use-send-offer.ts` after a refusal or a failed call. Verify: by keyboard on a local database, a refusal leaves focus on Send, and focus moved to the note meanwhile stays there; gate.
- [x] 4.5 In `narrowedEmpty` (`offer-picker-grids.tsx`), let You give name its own button, "Show all my objekts", for the reason `match`. Verify: You give empty through the switch shows it and it turns the switch off; You get and Hide not transferable still read "Turn off"; a closed post has no button; three languages; gate.

## 5. One spot a side

- [x] 5.1 Make the dashed box of an empty side the button that adds, and put a plus tile before the loose picks of a side with picks (Decision 9). Verify: every scenario of "One add spot per side", "Picks in the builder", "Hints on an empty side" and "A side a fix leaves empty"; the composer's tile is unchanged; gate.
- [x] 5.2 Reduce a side that can't be used to its heading and sentence. Verify: every scenario of "A side that can't be used"; gate.
- [x] 5.3 Move Receive at to Sending as, and stand You pay between the sides of a purchase where they stack. Verify: the scenarios of "Receive at in the offer builder", "Offer page layout" and "Offer page on a phone"; gate.
- [x] 5.4 Show the count as a number, with "of 200" from 180. Verify: a test at 0, 179, 180 and 200; the footer of the picker is as before; gate.
- [x] 5.5 Take out the messages nothing reads any more, and fit the loading placeholders to the new sides. Verify: 320, 390, 820, 1024 and 1440 px, in three languages, by pointer and by keyboard, with 0, 1, 6, 30 and 185 picks, a set, a blocked pick, a counter and a fix; gate.

## 6. Whole change

- [x] 6.1 Correct `apps/web/docs/offers.md`, `apps/web/docs/trade.md` and `packages/api/docs/offers.md` for groups 1 to 5. Verify: a search for "You give and You get" and "Any G for T" in the docs finds nothing out of date; format check passes.
- [x] 6.2 On a local database, send an offer on a post at 1 for 2, on one with no ratio, on a Sell post and on a Buy post, counter one and fix one, at 390 and 1280 px, light and dark. Run the web of the commit before against the new API. Verify: the scenarios of groups 1 to 5 hold, and the old page works.
- [x] 6.3 Add one changelog entry, short and in English, in `components/layout/changelog-entries.ts`: You get first in offers, the post's name, text and ratio on the offer page, and that an offer must meet the ratio a post sets, 1 for 1 included, or pay a top-up. Verify: the entry opens in the app; gate.
- [x] 6.4 `deslop` on the branch, then `bun run check` and `bun run build` pass at the root. Update the `AGENTS.md` of each touched package whose conventions or traps changed, or state in the commit that none did.

## 7. After the reviews

- [x] 7.1 Return the post's own name from `suggestOffer` and take the override out of the form; You get first in the added-matches line in three languages. Verify: the line is written once at opening on a named post; gate.
- [x] 7.2 Keep the status silent until every read the page opens with has ended. Verify: `live-text.test.ts` has a disabled and a failed read; gate.
- [x] 7.3 Keep "You give nothing yet." until an amount above 0 is typed, count only You get picks that can be sent, and leave out "You give 0." Verify: `ask-text.test.ts`; gate.
- [x] 7.4 Put the in and out marks on My trades rows and collapsed cards. Verify: one line at 320 px, light and dark, "You get" and "You give" read in text; gate.
- [x] 7.5 Keep the Japanese ratio from breaking inside a word on a Trade post. Verify: 320, 390 and 1280 px in Japanese; gate.
- [x] 7.6 Add the deltas the reviews found missing. Verify: `openspec validate offer-builder-rework` passes.
- [x] 7.7 Keep amounts and "Nothing" whole in summaries, give each side its own line in My trades on a phone, and keep a collapsed card's status readable. Verify: `format.test.ts`; 320, 390 and 1280 px with money alone, names and money, nothing, an accepted, a countered and a completed offer, and Korean at 390 px; gate.

## Workflow follow-up

- `code-reviewer`, `pstack:no-comments` and `ui-reviewer` before the merge. Screens are built by `ui-builder`.
- The owner merges and deploys the web, and archives this change after.
