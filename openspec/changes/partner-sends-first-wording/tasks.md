# Tasks

## 1. Words on the trade page

- [x] 1.1 Add `offer_chip_they_first` and `offer_next_they_first` to `apps/web/messages/{en,ko,ja}.json` with the text in design.md, and regenerate `src/paraglide/`. Verify: both keys exist in all three languages; lint, typecheck and build pass for `web`.
- [x] 1.2 In `next-step-text.ts`, make `yourTurnText` return the new title and only the suggestion line when `body` is `firstThem`, and add the banner's chip text for a whole step; use it in `next-step-banner.tsx`. Leave `stepChipText` as it is. Verify: `next-step-text.test.ts` covers the chip, title and body for `firstYou`, `firstThem` and `firstThemSent`, one objekt and several, and a partner with a receiving profile; the chat tests pass unchanged; lint, typecheck and build pass for `web`.
- [x] 1.3 In `next-step.ts`, make `sideStatus` return `waitingOnThem` for You get while the partner is suggested first and has not sent everything. Verify: `next-step.test.ts` covers the partner suggested (nothing sent, part sent), the viewer suggested, and no suggestion; lint, typecheck and build pass for `web`.

## 2. Check

- [x] 2.1 Open a swap in progress on the local dev server from both sides, at 1440 px and 390 px, in en, ko and ja. Verify: the waiting side shows the words in the spec with no clipped text, the other side is unchanged, and the chat strip still reads "your turn". Local test rows need the owner's OK first; without it, record this as not checked. Result (2026-12-27, local trade 8165, dark mode, both sides): all as specified; at 390 px the title takes three lines in each language, and the chat strip and Inbox row still read "Your turn".
- [x] 2.2 Update `apps/web/docs/offers.md` if it describes the Your turn words, and state whether any `AGENTS.md` changed. Verify: `bun run check` passes. Result: `offers.md` does not describe these words, so it is unchanged, and no `AGENTS.md` changed.

## Workflow follow-up

- A native reader checks the two ko and ja strings.
- Archive after the web is deployed.
