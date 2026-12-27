# Tasks

Each task ends with lint, typecheck and build passing for `web`.

## 1. The order

- [x] 1.1 Add `ratio_me_you` (design.md, Decision 4) to `apps/web/messages/{en,ko,ja}.json` and regenerate `src/paraglide/`. Verify: the key exists in all three languages.
- [x] 1.2 In `features/list/ratio-picker.tsx`, show it beside the label, muted and hidden from screen readers. Verify: it shows in Set ratio, Add rule, Edit rule, the list's Edit form, and the composer's Ratio for all and rule popovers, on a have and a want list, with and without a list ratio; the choices keep their accessible names.
- [x] 1.3 In `ListRatioControl` (`features/trade/composer/preview-entries.tsx`), show it after the ratio when one is set. Verify: both sides, with a ratio and at 1:1, in en, ko and ja, with nothing cut.

## 2. Check

- [x] 2.1 Look at the composer and the list page's dialogs in light and dark, at 1440 px and 390 px. Verify: nothing is cut, and the chips on tiles and rules are as before. Local test rows need the owner's OK first. Result (2026-12-27): checked without test rows, on a temporary page that rendered the real button, picker, rule popover, Set ratio dialog, list form, Add rule and Edit rule with made-up lists: en in dark and light at 1440 px and dark at 390 px, ja light and ko dark at 390 px. Nothing was cut, and the chips read "1:2" and "2:1". Not checked: the composer and a list page signed in, with a stored list.
- [x] 2.2 Add to "Trade ratio" in `apps/web/docs/trade.md` that both sides read me:you, and that "me:you" shows only where the owner sets a ratio. Say whether any `AGENTS.md` changed. Verify: `bun run check` passes. Result: `trade.md` updated, and `apps/web/AGENTS.md` now sends an edit of `ratio-picker` or `ratio-text` to it. `bun run check` and the build pass on top of `8983480b`, which loads the Paraglide plugin from `node_modules`.

## Workflow follow-up

- A native reader checks the ko and ja string.
- Archive after the web is deployed.
- Two weeks after the deploy, count on production, read-only, the have-led posts made since the deploy that use "Ratio for all", and how many of them have it on both sides. It was 18 of 72 over all such posts on Trade on 2026-12-27. Decide on the warning from that (design.md, Decision 3).
- Once this is live, tell CrolliZ, and delete their line under "Replies to send" in `design/backlog.md` if it was sent.
