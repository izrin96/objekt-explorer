# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build; `apps/web` is built once in 2.4). Tests cover pure modules only. Production is read-only. No changelog entry: the owner has not announced RS yet. No `git stash`: use a WIP commit.

## 1. The rule

- [ ] 1.1 Add `packages/api/src/lib/compare-version.ts` with the word of an entry and the match (design.md, Decision 1). Verify: `compare-version.test.ts` covers all sixteen pairs of the four words in one collection; the same word in two collections; a collection that can't be a reprint, new and old; and an entry with its own version beside one with a copy.

## 2. The reads

- [ ] 2.1 Turn `fetchListSlugs` into `fetchListObjekts` and keep `compare.listSlugs` on it (Decision 3). Verify on the local database: for one bound, one want, one general and one unbound sale list, `listSlugs` returns the same slugs before and after; a want list with a rule and an exact want of one collection gives the exact word only.
- [ ] 2.2 Give each source entry its word, read the profile's versions only when a word asks for it, and compare with the rule (Decisions 2 and 4). Verify on the local database, with marks and entries set by hand on a throwaway copy: every scenario of `specs/web-compare/spec.md` holds; a source without season 01 objekts sends no more statements than before; two comparisons of older lists, both modes, give the same entries as before.
- [ ] 2.3 **Needs the owner's go-ahead for the run.** Time the profile read on production, read-only, for a bound list of a few hundred season 01 copies against a small and a large profile, five rounds each. Verify: the medians are written here; the comparison takes no more than half as long again as today, or the read is changed and timed again.
- [ ] 2.4 Look at the list page at 1440 px and 390 px, light and dark: missing and matches against a profile and a list, with a want list of both versions and with a list that hides serials, then with Combine and the Version filter on. Verify: chips and counts are right, nothing else changed, and `bun run build --filter=web` passes.

## 3. Docs

- [ ] 3.1 In `packages/api/docs/lists.md`, Versions, say that Compare has its own rule in `lib/compare-version.ts`, and that an entry with no version matches either there. Say which other `AGENTS.md` files changed: none is expected. Verify: `bun run check` and `openspec validate compare-by-version --strict` pass.
