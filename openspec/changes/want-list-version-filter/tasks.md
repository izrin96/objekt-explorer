# Tasks

Each task ends with lint, typecheck and build passing for `apps/web`. Tests cover pure modules only. Production is read-only. No changelog entry: the owner has not announced RS yet. No `git stash`: use a WIP commit.

- [ ] 1.1 Add the pure function of Decision 1 in `features/list/`, for whether an entry that names no copy stays under a version. Verify: its test covers each cell of the table, for a want list and a sale list.
- [ ] 1.2 Narrow the entries by it in the list view and offer the filter (Decisions 2 and 3). Verify in a browser at 1280, 390 and 320 px, light and dark, in en, ko and ja: every scenario of the three requirements in `specs/web-reprints/spec.md`; a bound list, a general list and an unbound have list look and filter as before; Set version, Set count, Set price, Remove and Select all under a version act on what they say; Compare and Show my matches still work with a version chosen.
- [ ] 1.3 Say whether an `AGENTS.md` or a doc of `apps/web` or `packages/api` needs a line. Verify: `bun run check`, `bun run build --filter=web` and `openspec validate want-list-version-filter --strict` pass.

## Workflow follow-up

- Archive `trade-version-filter` first: it changes the same requirement, and the text here starts from its version.
