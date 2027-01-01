# Tasks

Every task ends with `bun run lint`, `bun run typecheck` and `bun run build` passing in each package it touches (`packages/lib` and `packages/api` have no build). Browser checks run on the local dev server against the local database. Read `apps/web/AGENTS.md`, `apps/web/DESIGN.md` and `packages/api/AGENTS.md` first, with `packages/api/docs/lists.md` (Lists, Wants of one version, Want count) and `packages/api/docs/offers.md` (Receiving profile). Nothing in the repo names a competitor.

## 1. Grid rules

- [x] 1.1 Add `packages/lib/src/grid.ts` with `gridSlot`, `GRID_NUMBERS` and `gridReward` as design.md, Grid rules, describes. Verify: `grid.test.ts` covers the three editions of tripleS and ARTMS, online and physical in one slot, idntt's Basic and its 301Z and 302Z, tripleS Atom01's 216Z to 219Z, ARTMS Atom01's 203Z to 206Z, an offline Special, a Double, and a Unit, which has no slot. Done on 2027-01-01: `grid.test.ts` passes over every case named.
- [x] 1.2 Take the grid sizes of `apps/worker/src/lib/reprint-rule.ts` from `GRID_NUMBERS` and delete its `GRID_SIZE`. Verify: `reprint-rule.test.ts` passes unchanged, and `import-boundary.test.ts` passes. Done on 2027-01-01: both pass unchanged.
- [x] 1.3 Add to `docs/objekts.md`, Special Grid, what design.md's Context measured on 2027-01-01: a grid gives one of the two Specials of its edition, about evenly, for all three artists, and idntt's Basic 101Z to 108Z give 301Z or 302Z. Verify: each line carries its label and date. Done on 2027-01-01.

## 2. The owner's open trades

- [x] 2.1 Add `packages/api/src/lib/offer-open-legs.ts`, which turns leg rows, the caller, a profile address and the marks of the copies coming into what `offer.openLegs` answers. Verify: its test covers a named copy and an any-copy leg given, a leg given from another profile, a copy coming with no receiving profile chosen, with this one chosen and with another chosen, an original, an RS and an unknown copy, and a caller who is `user_b`. Done on 2027-01-01: every case named passes. What this read calls not known for an any-copy leg is an original to the tab when the collection can't be a reprint.
- [x] 2.2 Add `services/offer/open-legs.ts` and the `authed` procedure `offer.openLegs`, with a limit per user as its neighbours have. Refuse an address the caller has not linked. Verify: against a throwaway copy of the local database, it answers the legs of a trade in progress for both parties, nothing once that trade is completed or cancelled, and a refusal for the partner's address. Done on 2027-01-01 on a throwaway copy with stand-in trades between two accounts: both parties get their legs (a named copy, any copy, a copy coming on both profiles, and one only on the profile chosen to receive), nothing of a trade once it is cancelled or completed, and the partner's address is refused.
- [x] 2.3 Ask the owner for this one production read, then time the statements of 2.2 read-only, three rounds each, for the people design.md, Cost, names, with `EXPLAIN (ANALYZE)` of the slowest. Verify: times and sizes are written here, without names or addresses, all under 200 ms and 50 kB; else build the fallback in design.md and time that. Done on 2027-01-01, about 15:25 UTC, read-only, server load 4 to 5, three rounds each. Slowest round of the two statements together, and the size of what they read: most legs ever (2,233, none open) 1.0 ms, nothing; most open legs (13) 0.2 ms, 1.1 kB; an ordinary trader (53 legs, 2 open) 0.3 ms, 0.3 kB; the largest holder (2 legs, none open) 0.1 ms, nothing. `EXPLAIN (ANALYZE)` for the first: 0.28 ms, 4 blocks, from `trade_leg_open_idx` and the index by user together. The marks of copies coming are a read by primary key and were not timed.

## 3. Raising wants

- [x] 3.1 Add `topUp` to `addToListInputSchema` and `fitWants`, and pass it through `addEntries` and `addWants`. Refuse it on a list that is not a want list. Verify: `want-count.test.ts` covers wanted 1 and needed 2, wanted 5 and needed 1, not wanted and needed 3, needed again with no change, Any beside an exact version, Original over an Any, and the limit of 20 over both versions; its cases of today pass unchanged. Done on 2027-01-01: every case named passes, and those of before pass unchanged. A collection left out only by the limit of 20 is counted there, not in `skipped`.
- [ ] 3.2 Add the option `wantOnly` to `openAddToList` and the dialog, as design.md, The dialog opens for wants only, describes: want lists only, Create with the type set to Want, the line in place of Skip duplicates, the starting version, and the count in the preview. Verify: `add-to-list-source.test.ts` covers the lists offered, the repeats sent with `topUp`, and the starting version for a collection with and without reprints; the dialog opened from a card and from Market sends the same request as before.
- [x] 3.3 Describe `topUp` in `packages/api/docs/lists.md`, Want count: what it raises, that it never lowers, and why it is not `list.setCount`. Verify: the section names the lock it runs under. Done on 2027-01-01.

## 4. Counting

- [x] 4.1 Add `apps/web/src/features/profile/grids/shape-grids.ts`, pure: the grids of a catalogue, their counts from owned copies, locks and open legs, with RS and without, then ready, missing, spare and what to ask for at a plan. Verify: `shape-grids.test.ts` covers every scenario with numbers under these requirements of `web-grids`: Copies that count, Physical and online together, Promised copies, Locked copies, Grids that can be completed now, Grids to plan, Missing numbers, Spare copies, RS copies in a grid, Leave RS out, A copy too new to have a mark, On the way, and a grid with a number that does not exist. Done on 2027-01-01: every scenario named passes, but for "Received on the other profile", which `offer.openLegs` answers and its own test covers.
- [x] 4.2 Add the order, the two parts and the count of grids with nothing usable to the same module. Verify: the test covers the scenarios of Easiest first and Grids with nothing usable, and that a plan does not change the order. Done on 2027-01-01.

## 5. The tab

Built by the `ui-builder` agent from design.md, The screen, and `specs/web-grids/spec.md`.

- [ ] 5.1 Add the route `@{$nickname}/grids.tsx`, its search schema, its title, the tab for the owner, and a view that loads the copies, locks and open legs, with the loading, failing and owner-only states. Refresh `offer.openLegs` in `invalidateOfferLists`. Regenerate the route tree. Verify: another signed-in account and a signed-out visitor see neither the tab nor a request to `offer.openLegs`; a failed read shows Try again and no count; counting 110,000 made-up copies takes under 100 ms on a desktop, with the time written here.
- [ ] 5.2 Add the list and the open grid: rows, one open at a time, the numbers and their labels, the two Specials, Grids to plan, the RS notes, Leave RS out, the line with Show, and the objekt view, with Physical for a number held both ways. Add the optional facet keys to `FilterBar`. Verify: lint, typecheck and build pass, and the filters of Home, Collection, Progress, Market and a list are as before.
- [ ] 5.3 Connect Add missing to want list to the dialog of 3.2. Verify: on a throwaway copy of the local database, each scenario of Add missing to want list, Raise wants to what the plan needs, and Version of wants from the Grids tab gives the list its spec says.
- [ ] 5.4 Add the messages of design.md, UI words, to en, ko and ja, and run `bun run paraglide:compile`. Verify: `bun test` in `packages/lint` passes, and no message is left that the tab does not use.
- [ ] 5.5 Browser pass at 1280, 390 and 320 px, dark and light, in the three languages, with the keyboard too, over every scenario of `web-grids` the tests don't cover. Use a throwaway local copy with stand-in objekts: two linked profiles, a trade in progress each way, locked, RS and physical copies, and a grid of each artist. Verify: the results are written here, with no sideways scroll of the page at 320 px, and the scenarios not seen are named.

## 6. Docs and the whole check

- [ ] 6.1 Add `offer.openLegs` to `packages/api/docs/offers.md` with its rule for several linked profiles. State here whether any `AGENTS.md` changes (root, `apps/web`, `apps/worker`, `packages/api`); none is expected beyond a row that points at a changed doc. Verify: `bun run check` passes from the root, and `openspec validate grid-page --strict` passes.

## Workflow follow-up

- The reviews the root `AGENTS.md` asks for before a merge: `deslop`, `code-reviewer`, `pstack:no-comments` and `ui-reviewer`.
- Archive on the branch, then ask the owner to merge. The push and the deploy each need their own yes.
- In `notes/`: take step 1 out of the backlog item, keep step 2 with what this change left for it, and write the checks of design.md, After the deploy, into `open.md`.
