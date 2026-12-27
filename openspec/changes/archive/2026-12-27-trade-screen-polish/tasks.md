# Tasks

## 1. The seven fixes

- [x] 1.1 Make the seven changes in proposal.md. Verify: lint, typecheck, tests and build pass for `web`, and no `uppercase` is left in `features/trade`, `features/offers` or `features/chat` but on a currency field.

## 2. Check

- [x] 2.1 Look at Browse, For you, New post, My trades, a trade the viewer pays in, an offer card and a post card in chat, at 1440 px and 390 px. Verify: each fix shows, labels don't wrap or collide, and the page doesn't scroll sideways. Signed-in pages need the owner's OK for a local session. Result (2026-12-27): passes at both widths. Not seen in the browser: a For you with matches (the test account has no lists), the "Have" and "Want" rows of a chat post card (every card opened showed its match rows instead), and the "Copied" toast.
- [x] 2.2 State whether any `AGENTS.md` changed. Verify: `bun run check` passes. Result: none changed.
- [x] 2.3 After the review: drop a wrapper left in `matching-controls.tsx`, pass My trades' sections their count, and correct the change's text (cancelled trade, offer card labels, the Can swap heading, the facets on a phone). Verify: `bun run check` and the web build pass. Result (2026-12-27): both pass; read in the code, not looked at again in the browser.
