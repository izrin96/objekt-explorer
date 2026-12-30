# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). No `git stash`, no write to production. No changelog entry: RS is not announced.

"Local copy" is a throwaway database made from `prodcopy`, named after the workspace and dropped afterwards. It holds no version, so rules are given one by hand there. A task marked **production** needs the owner's go-ahead, only reads, runs with `PGOPTIONS='-c default_transaction_read_only=on'`, and writes its numbers here.

## 1. The rule and its rows

- [ ] 1.1 Add `list_rule.version` to `packages/db/src/schema.ts` and write the migration (design.md, Migration Plan). Verify: a second `db:generate` finds nothing to change; on the local copy it runs in under a second and gives up while another session holds the table; the web and worker of the commit before it add, edit and refresh a rule on the new schema.
- [ ] 1.2 **Production.** Read how many copies are marked `reprint`, how many collections they cover by season and class, and time `reprintedSlugs()` five times with its plan. Read `work_mem` and `hash_mem_multiplier`, and how many rules and rule rows could take a version. Verify: the numbers are here and correct design.md where it says "not known"; if the read takes over a second, the owner sees it before 1.4.
- [ ] 1.3 Put `version` in `ListRuleDef`, both inputs, `ruleDef`, `ruleDefSchema`, `ruleDefKey`, `ruleLabel` and `ruleLine`, and give `expandRule` a version for each slug (Decision 1). Give `ruleEntryDiff` the rows to update (Decision 5). Verify: `list-rule.test.ts` covers Any, Original and RS over a season with and without reprints and over any season, an input with no version, and each line of "A rule's version in exports"; `rule-entries.test.ts` covers a change of version that keeps every id.
- [ ] 1.4 Add `reprintedSlugs()` and read held copies by version in `heldSlugs`; pass both through `readRule` for the API and `refresh-list-rules.ts` (Decisions 2 and 4). Verify: tests cover an owner with the original only, the RS only, both, and a copy too new to be marked; a refresh whose read fails or is empty leaves RS rules as they are; the worker's import-boundary test passes.
- [ ] 1.5 Add `dropCovered`, call it from every writer Decision 3 names, leave covered collections out of the sync, and take the list's lock first in `updateRule` and in the refresh of a versioned rule. Copy the version in `insertRuleCopies`. Verify on the local copy: each row of Decision 3's table, through each writer; an edit, a refresh and an add of the same list at once end without a deadlock and with no versioned rule row beside an Any; Turn into objekts keeps versions.
- [ ] 1.6 Update `packages/api/docs/lists.md` (Wants of one version, Want-list rules). Verify: it says that a versioned rule steps back, who calls `dropCovered`, and that a new writer of entries by hand must.

## 2. Alerts and matches

- [ ] 2.1 Change the versioned test in `pairsSql` to the index probe of Decision 6, and key `ruleRows` in `wantIndexes` by match key. Verify: on the local copy the query returns the same pairs as before with no version, and with 1,000 entries given one; `trade-viewer.test.ts` covers an Original and an RS rule on one list.
- [ ] 2.2 On the local copy, give all 312 rules a version (about 248,000 rows), run `ANALYZE list_entries`, and time `pairsSql` before and after 2.1 for one ordinary run, twelve people, the busiest recipient, the busiest partner and a run of 5,000 pairs already told of; time `loadContext` for the same five. Verify: the numbers are here, and no run is slower than with no version by more than its own spread.
- [ ] 2.3 Run the alert job on the local copy through each scenario of `specs/web-notifications/spec.md`, with marks set in a throwaway indexer. Verify: each alert comes once, and a second run adds none.

## 3. The interface

- [ ] 3.1 Load `better-writing`. Add the three strings of design.md, Decision 7, and `version` to `RuleDraft`, `toInput`, `ruleInputOf`, `fromRule` and the patches. Verify: `rule-draft.test.ts` covers a round trip and that a season or artist without reprints puts the version back to Any.
- [ ] 3.2 Load `better-ui` and `better-accessibility`. Add the choice to `RuleForm` and its texts to `RulePreview`. Verify in the browser at 390 and 1440 px, in en, ko and ja, in the dialog and the composer's side sheet: each scenario of "Choosing a rule's version", by keyboard too.
- [ ] 3.3 Show the version in `RuleFace` and in the tile's accessible name. Verify in the browser, light and dark, on the list page, Browse, a post's "+N" sheet and the composer: the RS chip and Original are clear of the ratio chip, a rule with 8 members wraps at 390 px, and a screen reader's name says Reprint.

## 4. Copies, export and the API

- [ ] 4.1 Check the version in Copy as new list, Copy from a list, Keep a copy, the CSV, share text and the Discord format. Verify: `list-copy.test.ts` and `list-csv.test.ts` cover it, and `/api/v1/lists/{slug}/rules` gives `version` in its answer and its documentation.

## 5. Before the release

- [ ] 5.1 Walk the whole flow on the local copy with two accounts: each row of Decision 3's table, then change the version, on For you, Browse, a person page, the offer builder and the alert. Verify: every surface agrees.
- [ ] 5.2 On the local copy, run the web and the worker of the commit before this change against rules with a version, one at a time. Verify: what each does is what design.md, Migration Plan, says, and the next refresh of the new worker corrects it.
- [ ] 5.3 **Production.** Time before and after, with a local build in which `fetchExactWants` also returns the rows of rules that could take a version: `recountPartners`, `fetchViewer`, Browse with Only matches and You give's picker, for the account with the most wants, the one with the most haves and the one with the most such rule rows; `loadContext` and `pairsSql` for the first four cases of 2.2, with how many of the pairs were already told of; and `readRule` with a version for the rule owner who holds the most objekts. Verify: the median and range are here, and the owner agrees before the release.
- [ ] 5.4 Update `apps/worker/AGENTS.md` (Want alerts, Want-list rules) with the index probe and the deploy order, and say whether another `AGENTS.md` changed. Run `bun run check` and `openspec validate rule-version --strict`. Verify: both pass.
