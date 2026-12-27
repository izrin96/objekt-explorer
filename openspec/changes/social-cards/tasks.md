# Tasks

These rules hold for every task: no commit, push, stash or deploy without the owner's word; every local run uses `.env.local`; production is read-only; comments state only a non-obvious why. "Checks pass" means `bun run check` and `bun run build --filter=web`.

## 1. Drawing

- [x] 1.1 Add Takumi, the fonts and `ogRuntimeFiles` in `vite.config.ts` (design Decision 3). Verify that the Docker image draws a card as user `bun` on arm64 and x64.
- [x] 1.2 Add a layout for each `OgCard` kind and `renderOgCard`. Verify with `bun run og:fixtures` that Korean, Japanese, emoji, long names, 0, 1 and many artworks and a broken artwork look right at 1200 px and at 400 px. Checks pass.

## 2. Data and route

- [x] 2.1 Add the path functions in `features/og/target.ts`, with tests for names with dots, slashes and Korean. Checks pass.
- [x] 2.2 Add `loadOgCard` and its reads (design Decision 2). Verify against local data that a post-only list, an unknown slug and a person Trade doesn't show give no card. Checks pass.
- [x] 2.3 Add `/og/$` with the image cache and its headers (design Decision 5). Verify the headers, the 503 and the fallback with the indexer down. Checks pass.

## 3. Pages

- [x] 3.1 Name a card in the `head` of every page the proposal lists, and the site's in the root route (design Decision 6). Verify as Discordbot and Twitterbot that each page has one of each tag. Checks pass.

## 4. Before release

- [x] 4.1 Verify that the production image, started as it is deployed, answers `/og/...` over HTTP for every kind of card.
- [x] 4.2 Run `/pstack:no-comments` and a review of the whole change, and fix what they find. Checks pass.
- [ ] 4.3 A native reader checks the two new Korean and Japanese strings.
- [x] 4.4 The owner decides where to credit Twemoji. Done 2026-12-27: one line in the About dialog (`about_emoji_credit`).
- [ ] 4.5 After the deploy, paste a list, a profile and a post into Discord and X, and check that the edge caches the image (`cf-cache-status`).
- [x] 4.6 Update the `AGENTS.md` of each touched package whose traps this changes, or state that none did. None did.
