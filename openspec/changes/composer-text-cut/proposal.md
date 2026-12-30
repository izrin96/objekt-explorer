# Proposal

## Why

The trade post composer explains too much. On a phone, a Swap post shows 9 helper texts, 136 words, and many repeat the label above them. A few are wrong: one asks for a want list, though a side is no longer a list, and one hides that adding objekts to a followed side changes the list itself. The owner agreed a version with 4 texts, 26 words.

## What Changes

Route: `/trade/new` (New post, Edit post and Post again), with its sheets and dialogs.

- Texts that repeat a label go: the line under the page title, and those under Hide serials, Currency, Description and an unticked "Also open to swaps". Description says "(optional)" in its label.
- The preview no longer says who the post matches. The post type, its tags and the "also pay" text say it.
- The preview's own line shows on Edit post only, and says what saves right away and what waits for Save.
- A followed side says that changes go both ways.
- The note that the description comes from a followed list gets an Edit list button, which opens the same form as the pencil in the preview.
- Every other helper text there gets shorter, in English, Korean and Japanese.
- On the list page and in the preview, the not-transferable line reads "3 not transferable" with Remove; in the preview it joins what Trade leaves out when the two say the same.
- With no linked Cosmo profile, each have or sale side says it once, as a link, started or not.
- Objekts left out of Trade are counted once each, by reason where it is certain.
- The settings are headed Have, Want and Sale, as the preview is; no preview shows before a post type is picked.
- Keyboard: focus is no longer hidden behind the phone's Save bar, Remove gets focus back after Cancel, and the checked post type is read with its text.
- Fixed: "Pick a want list first." asks for something the composer no longer has; the line about a list bound to no Cosmo profile shows twice in Add objekts.

Every text, in the three languages, is in design.md.

## Non-goals

- Trade's "?" popover, the "See all" sheets on Trade, and the offer builder.
- The list page's create and edit forms, which have their own text for the same switches.
- What the composer does or saves. Only its words and one button change.
- These texts, which stay word for word: Add objekts' note for a side on Trade, the note that posting ends another post, the three lines about "Open to other offers", and the unpair, discard and remove-a-side dialogs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: what the composer says about matches, saving, a followed side, its description and the Add objekts and All objekts sheets; where Edit list shows; and when a setting has helper text.
- `web-lists`: what the line about objekts that can't be transferred says, and its button.

## Impact

- `apps/web/src/features/trade/composer/`: `page.tsx`, `settings.tsx`, `side-settings.tsx`, `preview.tsx`, `add-objekts.tsx`, `ticked-tray.tsx`.
- `apps/web/src/features/trade/`: `composer-lists.tsx`, `post-kind-text.ts` and its test.
- `apps/web/src/components/shared/switch-row.tsx`: its description becomes optional.
- `apps/web/src/features/list/`: `remove-untransferable.tsx`, `list-view.tsx`.
- `apps/web/messages/{en,ko,ja}.json`: 23 messages change, 22 go and 8 are new.
- Web only: no migration, no API change.
