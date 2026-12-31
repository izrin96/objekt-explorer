# Tasks

Each task ends with lint, typecheck and build passing for `apps/web`. The words are in design.md, The text. A task that removes a key removes it from `en.json`, `ko.json` and `ja.json` together with the code that read it; the structure test fails otherwise. Run `bun run paraglide:compile` after changing the message files.

## 1. Page and settings

- [x] 1.1 Make `description` optional in `SwitchRow` and `hint` optional in `OptionCheck`: without one, draw no element and set no `aria-describedby` (design.md, Decision 1). Verify: typecheck passes with every other use of `SwitchRow` unchanged.
- [x] 1.2 In `page.tsx`, drop the page title's description. In `settings.tsx`, drop `sale_note` and pass no hint to an unticked "Also open to swaps". In `side-settings.tsx`, drop the Hide serials text and the currency hint with its `aria-describedby`. Remove the five keys. Verify: on Sell, each of those controls has no `aria-describedby`, and "also pay" still points at its reason while disabled.
- [x] 1.3 In `settings.tsx`, make `FieldHint` draw only the load error for the description, and point the field at it only then. Remove `description_hint` and change `description_label`. Verify: with `list.find` made to fail in the browser, the description is disabled and described by the error, and Retry loads it; without the failure it has no `aria-describedby`.
- [x] 1.4 Put `side_needs_profile` in place of `have_needs_profile` and `sale_needs_profile`, keeping the link. Verify: with no linked profile, Has and Selling each show it once, followed by the link to `/account/profiles`.
- [x] 1.5 Change `trade_kind_swap_desc`, `trade_kind_sell_desc`, `trade_kind_buy_desc`, `name_hint`, `remove_on_receive_desc`, `also_pay_hint`, `also_pay_needs_want` and `also_swap_hint`. Verify: the three files match design.md's table, and `list_remove_on_receive_desc`, which the list form reads, is unchanged.

## 2. Description note

- [x] 2.1 In `settings.tsx`, add the note with its Edit list button and `EditListDialog` (design.md, Decision 4), take the lead list's slug from `page.tsx`, and change `description_follows`. Verify in a browser: with Has following a list, the button opens the same form as the pencil, with no Trade line; Cancel, Escape and Save each return focus to it; the pencil's form returns focus to the pencil; a rename shows in the note and on Has; a changed description is on the list at once.

## 3. Preview

- [x] 3.1 Remove `matchLines`, its imports, the live region in `preview.tsx`, the eight keys and the `matchLines` block of `post-kind-text.test.ts`, with the constants only that block reads. Verify: the `previewTags`, `rowNote` and `unpairText` tests pass unchanged, and the preview shows the same tags as before for Swap, Sell with and without swaps, Buy and "also pay".
- [x] 3.2 Show `preview_desc` only when `request.replaces` is set, and change it. Verify: it shows on Edit post, and not on New post, Continue or Post again.
- [x] 3.3 Change `follows_list`, `unshown_some` and `unshown_all`, and use `unshown_some` for one objekt in place of `unshown_one`. Verify: sides with 1, some and all of their objekts left out read as design.md says, in the three languages.

## 4. Sheets and dialogs

- [x] 4.1 In `add-objekts.tsx`, draw `SheetDescription` for a have or sale side with a profile only, and change `add_source_owned`. Remove `add_source_want`. Verify: on Wants the sheet has a title and no `aria-describedby`, with no console warning; on a list bound to no profile the text shows once, at 1280 px and 390 px.
- [x] 4.2 Remove `add_tray_empty_stacked` and `TickedTray`'s `emptyText` prop, and change `add_price_hint`. Verify: the empty tray reads "Tap cards to tick them." on Has, Selling and Wants.
- [x] 4.3 Change `all_desc`, `copy_into_desc`, `follow_desc` and `stop_follow_desc`. Verify: each dialog reads as design.md says, and Follow a list's choices are still described by its text.
- [x] 4.4 Draw the count inside `RemoveUntransferable` and change `list_untransferable_one`, `list_untransferable_some` and `list_untransferable_remove` (design.md, Decision 8). Verify: the list page and the preview read "3 not transferable" with Remove, the button's accessible name says what it removes, and the confirmation is as before.
- [x] 4.5 Say what can't be transferred once in the preview when it is all Trade leaves out (design.md, Decision 8). Verify at 320, 390 and 1280 px, dark and light: one line with the icon and Remove; two lines when some are no longer owned; the all-left-out text.
- [x] 4.6 With no linked profile, drop the Has and Selling settings and make the preview's reason the link (design.md, Decision 9), in place of task 1.4's text. Verify: Swap and Sell say it once.

## 5. Whole-page checks

- [x] 5.1 Count the words of a phone Swap post, as proposal.md does, from `en.json` before (`git show 21be330c3:apps/web/messages/en.json`) and after. Before: `lists_prompt`, `trade_kind_swap_desc`, `name_hint`, `hide_serial_desc`, `remove_on_receive_desc`, `also_pay_hint`, `description_hint`, `preview_desc`, `match_both`. After: `trade_kind_swap_desc`, `name_hint`, `remove_on_receive_desc`, `also_pay_hint`. Verify: 9 texts and 136 words before, 4 texts and 26 words after (29 with "one for each copy you get"), and the page at 390 px shows those four and no other helper text. Record the numbers here. Done: 136 words in 9 texts before; 29 words in 4 texts after (`en.json`), and a phone Swap post showed those four.
- [x] 5.2 Browser pass on a local copy, with the local database, at 1280, 390 and 320 px, in English, Korean and Japanese: New post as Swap, Sell with and without swaps, and Buy; Edit post; and a followed side. Open Add objekts, All objekts, Copy from a list…, Follow a list… and Stop following. Verify: each scenario of `specs/web-trade-browse/spec.md` that this change adds or edits holds; nothing overflows sideways or is cut, the description note with a long list name included; the page doesn't jump when the kind changes; no `aria-describedby` on the page names an id that isn't there; and nothing is new in the console. Record what was checked here. Done on a throwaway copy of the local database with made-up objekts, with `bun run check` passing: Edit post and the list page at 320, 390 and 1280 px in en, ko and ja, light and dark; New post as Swap, Sell with and without swaps and Buy, in English; a followed side, its note, Edit list and focus return; Add objekts, All objekts, Copy, Follow and Stop following; 1, some and all left out; no profile; the description read blocked and retried. No sideways overflow, no dangling `aria-describedby`, no console message in the composer passes that captured it. Not seen in the browser: Add objekts on a list bound to no profile (New post and Edit post don't lead there) and Post again (both read from the code).
- [x] 5.3 Read `apps/web/AGENTS.md` and `apps/web/docs/trade.md` against the change, and update them or state here that none changed: no convention or trap is expected to. Verify: `bun run check` passes. Done: neither file names a text or control this change touches, so both are unchanged.

## 6. Review fixes

- [x] 6.1 Set the page's bottom scroll padding from the composer's sticky bar and drop the preview's scroll margin (design.md, Decision 10). Verify at 390 and 320 px: Tab to the description, to the note's Edit list and through the preview leaves each above the bar.
- [x] 6.2 Change `follow_desc`; head the settings with `LIST_TYPE_LABEL` and remove the three heading keys; describe the checked post type; draw no preview before a post type. Verify: each scenario in the delta.
- [x] 6.3 Count each left-out objekt once, by reason, with `unowned_*` (design.md, Decision 8), and link a profile from a started side (Decision 9). Verify: one, some, all and both kinds; a side bound to an unlinked profile; no linked profile.
- [x] 6.4 Name Remove with `list_untransferable_remove_one` and `_some`, and return focus to it on Cancel and Escape. Verify on the list page and the preview.

Checked on throwaway local databases with made-up objekts, at 320, 390 and 1280 px, light and dark in English and the new texts in Korean and Japanese at 320 px. Not seen: Safari, a screen reader, and a listed collection on a followed list.

## Workflow follow-up

- A fluent reader checks the Korean and Japanese in design.md's tables.
- Archive `one-ratio-per-post` first: this change's "All objekts sheet in the composer" is written on top of its text.
