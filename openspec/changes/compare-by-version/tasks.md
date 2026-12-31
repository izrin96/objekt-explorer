# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build; `apps/web` is built once in 2.4). Tests cover pure modules only. Production is read-only. No changelog entry: the owner has not announced RS yet. No `git stash`: use a WIP commit.

## 1. The rule

- [x] 1.1 Add `packages/api/src/lib/compare-version.ts` with the word of an entry and the match (design.md, Decision 1). Verify: `compare-version.test.ts` covers all sixteen pairs of the four words in one collection; the same word in two collections; a collection that can't be a reprint, new and old; and an entry with its own version beside one with a copy.

## 2. The reads

- [x] 2.1 Turn `fetchListSlugs` into `fetchListObjekts` and keep `compare.listSlugs` on it (Decision 3). Verify on the local database: for one bound, one want, one general and one unbound sale list, `listSlugs` returns the same slugs before and after; a want list with a rule and an exact want of one collection gives the exact word only.
- [x] 2.2 Give each source entry its word, read the profile's versions only when a word asks for it, and compare with the rule (Decisions 2 and 4). Verify on the local database, whose indexer reads real reprints, with lists made for it and real profiles as targets: every scenario of `specs/web-compare/spec.md` holds, except a bound list that holds a reprint (2.5) and a copy too new to be marked (1.1); a source without season 01 objekts sends no more statements than before; two comparisons of older lists, both modes, give the same entries as before.
- [x] 2.3 **Needs the owner's go-ahead for the run.** Time the profile read on production, read-only, for a bound list of a few hundred season 01 copies against a small and a large profile, five rounds each. Verify: the medians are written here; the comparison takes no more than half as long again as today, or the read is changed and timed again.
  - Done 2026-12-31 12:09 UTC with the owner's yes, read-only, a bound list of 797 copies, 350 of season 01. The added read on the server, median of five: 3 ms for a profile of 135 copies and for one of 2,992, 38 ms for 74,562, 40 ms for 110,251. The whole comparison by the clock, old and new: 1,052 and 871, 841 and 796, 1,187 and 988, 1,173 and 955 ms; the spread within one side is larger than the difference, so it is no slower, and not shown to be faster.
  - The Cosmo spin account took 11.5 s for 200 collections, so it goes by collection alone (design.md, Decision 4); after that, 1,377 and 929 ms, one run each.
- [x] 2.4 Look at the list page at 1440 px and 390 px, light and dark: missing and matches against a profile and a list, with a want list of both versions and with a list that hides serials, then with Combine and the Version filter on. Verify: chips and counts are right, nothing else changed, and `bun run build --filter=web` passes.
- [x] 2.5 **Needs the owner's go-ahead for a throwaway database.** No local list bound to a profile holds a reprint. On a copy made for this, put one on such a list, with and without hidden serials, and check it as the source and as the target. Verify: "Two lists", "Hidden serials" and both scenarios of a want list that has a rule hold; the copy is dropped.
  - Done 2026-12-31, with the owner's yes: 18 comparisons in both modes, against want lists with and without a rule and against profiles, came out as the spec says. The copy is dropped.

## 3. Docs

- [x] 3.1 In `packages/api/docs/lists.md`, Versions, say that Compare has its own rule in `lib/compare-version.ts`, and that an entry with no version matches either there. Say which other `AGENTS.md` files changed: none is expected. Verify: `bun run check` and `openspec validate compare-by-version --strict` pass.
