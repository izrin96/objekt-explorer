# Tasks

Each numbered task is one commit and ends with `bun run lint` and `bun run typecheck` passing in `apps/web`. The web build runs once, in 3.1. Browser checks run on the local dev server against a throwaway copy of the local database, never production. Read `apps/web/AGENTS.md`, `apps/web/docs/trade.md` (Post composer) and `apps/web/DESIGN.md` first. No `git stash`: use a WIP commit. Nothing in the repo names a competitor.

## 1. What goes into a draft

- [x] 1.1 In `features/profile/grids/shape-grids.ts`, add `serial` to `GridCopy`, keep the pools on each number, and add `pickSpares`, as design.md describes. Verify: `shape-grids.test.ts` covers every scenario of Which copies a draft offers and Any-copy promises stay off a draft, the same locks and promises with Leave RS out on, a promise larger than what is held, and, over a table of counts, locks, promises and plans, that the number of ids equals `spare`, with no id twice, locked or promised by name. Its cases of today pass with only `serial` added to the made-up copies. Counting 110,000 made-up copies stays under 100 ms, with the time written here.
  - Done 2027-01-02: `shape-grids.test.ts` covers those cases; the table runs 0 to 6 online and 0 to 3 physical copies, every set of locks, four promises and plans 1 to 4, with and without Leave RS out. Over 4,800 made-up collections and 110,000 copies, medians of eleven on this computer: counting 6.3 ms before and 7.3 after (worst run 10.6); picking one grid's spares under 0.1 ms, and 12.1 ms with all 110,000 on one number.
- [x] 1.2 Add `features/profile/grids/draft-post.ts` with `makeDraft`, its calls handed in. Verify: `draft-post.test.ts` covers the order and inputs of the four calls (Swap, the profile's address on Has only, `with` on Wants, `topUp` with each slug repeated by its count, Original only on objekts that can be a reprint and only with Leave RS out on); a failure at each call and at the re-read of the lists, each deleting the draft and passing on the first error; a failure of the first call, which deletes nothing; a failing delete, which still passes on the first error; some copies left out; and none added, which makes no Wants.
  - Done 2027-01-02: `draft-post.test.ts` covers those cases with made-up calls (10 tests). With Leave RS out off, Wants sends no `versions`, as Add missing to want list does, so each is Any. Lint, typecheck and the web tests pass.

## 2. The button

Built by the `ui-builder` agent from design.md, The button and its state, and `specs/web-grids/spec.md`.

- [x] 2.1 Add `use-draft-post.ts`, hold it in `GridList`, and put Draft a post in `open-grid.tsx`, with its messages in en, ko and ja (`bun run paraglide:compile`). Add one line to `apps/web/docs/trade.md`, Post composer: the Grids tab makes both sides of a draft itself and opens it as Continue does, and has to read the account's lists again first. Verify: on the throwaway copy, signed in as a local test account, the first scenario of Draft a post from a grid opens the composer with those objekts, Your posts lists the draft as Not posted yet, and no row of `trade_post` is made.
  - Done 2027-01-02: on the throwaway copy, KimLip Binary01 1st (103, 106 and 107 spare once, 108 missing) opened the composer on Swap with those three on Has, bound to that profile, and 108Z on Wants; Your posts listed it under Not on Trade as Not posted yet; `trade_post` stayed at 2741 rows. Lint and typecheck pass.
- [x] 2.2 Browser pass over the scenarios of `specs/web-grids/spec.md` the tests don't cover, on the throwaway copy: the second profile, Back to the grid, a double press, pressed again later, leaving the tab meanwhile, a call failing halfway, the hour's limit, a copy sent away and the only spare gone, and a trade block. Then 1280, 390 and 320 px, dark and light, in the three languages, and the keyboard with focus after a failure. Fix what it finds. Verify: the results are written here, with the time from press to composer, no sideways scroll at 320 px, and the scenarios not seen named.
  - Done 2027-01-02, on the throwaway copy. Press to composer: 588 to 833 ms over five presses on the dev server.
  - Seen: the second profile (Has bound to it); Post and Cancel returning to the open grid; pressed again, a second draft with the first unchanged; leaving the tab while the first call was held, no composer and the draft kept; Wants failing, no draft left and Enter tries again; the connection lost for good after Has, the draft in Your posts with Has 3; the hour's limit, its reason shown and no draft; one spare refused by the server, the composer with the rest, the message and a new read of the copies; the only spare refused, no draft, the button gone after the read and focus on the grid's row; a trade block, the warning on top of the composer. Only missing numbers and nothing missing, no button; everything on the way, no button.
  - Found and fixed: two clicks in one task made two drafts, before the button was drawn as busy. A ref now drops the second. Mouse and Enter pressed twice make one.
  - 320, 390 and 1280 px, dark and light, en, ko and ja: no sideways scroll; where the buttons stack, their touch areas don't overlap. Tab goes from Add missing to want list to Draft a post.
  - Made up by changing requests or responses in the browser: the refused spare, the added copy that was the only spare or filled the last number, and the incoming copy. Not seen: a real copy sent away or used in Cosmo, Leave RS out on in the browser (tests cover what it sends), a screen reader (the toast is in a polite live region), a real phone.


## 3. The whole check

- [x] 3.1 Run `bun run check` from the root, `bun run build` in `apps/web` and `openspec validate grid-draft-post --strict`. State here whether an `AGENTS.md` changes; none is expected. Verify: all three pass, and the tree is clean.
  - Done 2027-01-02: `bun run check`, `bun run build` in `apps/web` and `openspec validate grid-draft-post --strict` pass. No `AGENTS.md` changes.


## Workflow follow-up

- The reviews the root `AGENTS.md` asks for before a merge: `deslop`, `code-reviewer`, `pstack:no-comments` and `ui-reviewer`.
- Archive on the branch, and add drafting a post to the Purpose of `openspec/specs/web-grids/spec.md`. Then ask the owner to merge; the push and the deploy each need their own yes.
- In `notes/`: take "Grid page, step 2" out of the backlog, and write the choices the owner confirmed into `decisions.md`.
