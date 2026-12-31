# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). No `git stash`, no write to production. No changelog entry: RS is not announced.

"Local copy" is a throwaway database made from `prodcopy`, named after the workspace and dropped afterwards. It holds no version, so rules are given one by hand there. A task marked **production** needs the owner's go-ahead, only reads, runs with `PGOPTIONS='-c default_transaction_read_only=on'`, and writes its numbers here.

## 1. The rule and its rows

- [x] 1.1 Add `list_rule.version` to `packages/db/src/schema.ts` and write the migration (design.md, Migration Plan). Verify: a second `db:generate` finds nothing to change; on the local copy it runs in under a second and gives up while another session holds the table; the web and worker of the commit before it add, edit and refresh a rule on the new schema.
- [x] 1.2 **Production.** Read how many copies are marked `reprint`, how many collections they cover by season and class, and time `reprintedSlugs()` five times with its plan. Read `work_mem` and `hash_mem_multiplier`, and how many rules and rule rows could take a version. Verify: the numbers are here and correct design.md where it says "not known"; if the read takes over a second, the owner sees it before 1.4.

  Read 2026-12-30 22:30 UTC, load 1.2 to 3.5, with the sale still running.

  - 76,724 copies are marked `reprint`: 69,705 from the sale, 4,503 from spins, 2,421 from grids, 95 from Cosmo. They are of 4,218 of the 6,005 eligible collections:

  | Artist | Class | With a reprint | Online in all |
  | --- | --- | --- | --- |
  | tripleS | First | 1,848 | 1,880 |
  | tripleS | Double | 1,127 | 2,016 |
  | tripleS | Special | 401 | 647 |
  | tripleS | Premier (Ever01) | 4 | 24 |
  | ARTMS | First | 363 | 500 |
  | ARTMS | Double | 405 | 629 |
  | ARTMS | Special | 70 | 154 |

  - The read of `reprintedSlugs()` (distinct slugs, `objekt_variant` joined to `objekt` and `collection`) took 4,977, 2,498, 1,884, 1,967 and 1,224 ms. Its plan makes one primary-key lookup on `objekt` for each reprint; 0.27 to 0.62 s of it is JIT. Over a second, so the owner saw it and chose on 2026-12-31 that the worker keeps the set in Redis (Decision 2).
  - `work_mem` is 4 MB and `hash_mem_multiplier` 2 on both databases.
  - 373 of 690 rules, on 269 lists, could take a version, and 309 of them skip what is owned. They hold 303,470 of the 656,211 rule rows. 248 entries by hand have a version.
- [x] 1.3 Put `version` in `ListRuleDef`, both inputs, `ruleDef`, `ruleDefSchema`, `ruleDefKey`, `ruleLabel` and `ruleLine`, and give `expandRule` a version for each slug (Decision 1). Give `ruleEntryDiff` the rows to update (Decision 5). Verify: `list-rule.test.ts` covers Any, Original and RS over a season with and without reprints and over any season, an input with no version, and each line of "A rule's version in exports"; `rule-entries.test.ts` covers a change of version that keeps every id.
- [x] 1.4 Add `reprintedSlugs()` and read held copies by version in `heldSlugs`; pass both through `readRule` for the API and `refresh-list-rules.ts` (Decisions 2 and 4). Verify: tests cover an owner with the original only, the RS only, both, and a copy too new to be marked; a refresh whose read fails or is empty leaves RS rules as they are; the worker's import-boundary test passes.
- [x] 1.5 Add `dropCovered`, call it from every writer Decision 3 names, leave covered collections out of the sync, and take the list's lock first in `updateRule` and in the refresh of a versioned rule. Copy the version in `insertRuleCopies`. Verify on the local copy: each row of Decision 3's table, through each writer; an edit, a refresh and an add of the same list at once end without a deadlock and with no versioned rule row beside an Any; Turn into objekts keeps versions.
- [x] 1.6 Update `packages/api/docs/lists.md` (Wants of one version, Want-list rules). Verify: it says that a versioned rule steps back, who calls `dropCovered`, and that a new writer of entries by hand must.

## 2. Alerts and matches

- [x] 2.1 Change the versioned test in `pairsSql` to the index probe of Decision 6, and key `ruleRows` in `wantIndexes` by match key. Verify: on the local copy the query returns the same pairs as before with no version, and with 1,000 entries given one; `trade-viewer.test.ts` covers an Original and an RS rule on one list.
- [x] 2.2 On the local copy, give all 312 rules a version (about 248,000 rows), run `ANALYZE list_entries`, and time `pairsSql` before and after 2.1 for one ordinary run, twelve people, the busiest recipient, the busiest partner and a run of 5,000 pairs already told of; time `loadContext` for the same five. Verify: the numbers are here, and no run is slower than with no version by more than its own spread.

  Measured 2026-12-31 on a copy with all 312 rules versioned (248,075 rows; no version first), PostgreSQL defaults (`work_mem` 4 MB, `hash_mem_multiplier` 2), load average 4 to 6 on 10 cores with another agent's dev server running. Median (range) in ms; old and new in turns where both were run. The indexer was made up, so its share of `loadContext` says nothing about production.

  | Case | `pairsSql` old, none | old, versioned | new, none | new, versioned | `loadContext` none | versioned |
  | --- | --- | --- | --- | --- | --- | --- |
  | Ordinary: the 500 newest entries, 292 pairs | 26 (23-28) | 26 | 25 (24-27) | 25 (22-28) | 7 (4-16) | 64 (60-87) |
  | Twelve people, 5,824 due | 85 (74-100) | 15,039 (12,781-15,380) | 85 (75-118) | 90 (84-95) | 23 (20-54) | 112 (96-298) |
  | Busiest recipient, 20,000 due | 245 (228-479) | 147,086 | 267 (228-298) | 226 (220-250) | 40 (37-46) | 54 (51-63) |
  | Busiest partner on Trade, 20,000 due | 418 (381-430) | 83,822 | 417 (388-505) | 427 (375-823) | 22 (20-30) | 124 (116-225) |
  | 5,000 already told of | 279 (263-400) | 57,701 | 269 (264-299) | 300 (286-502) | no pairs, not called | 215 (192-245) |

  Runs: 7 a side; 15 for the last row's new query; old query with versions, 3 for twelve people and 1 for the others. Old and new returned the same pairs in every case with no version, with 1,000 entries given one and with all versioned.

  `loadContext` was slower with versions, since `fetchExactWants` read every versioned row of the want lists asked (ordinary run: 52 lists, 136,116 rows, 62 ms). After its change (Decision 6), 7 runs each, none and all versioned: ordinary 8 (5-14) and 15 (14-21), twelve 24 (21-50) and 110 (105-122), recipient 35 (34-55) and 48 (45-62), partner 20 (18-28) and 143 (126-210), already told of 139 (123-150) versioned. So twelve people and the partner still take about 0.1 s more than their spread, accepted for a job that runs every 5 minutes. In the last row the new query's median is 31 ms higher with versions, under the 35 ms spread of no version, and it returns 565 pairs against none.
- [x] 2.3 Run the alert job on the local copy through each scenario of `specs/web-notifications/spec.md`, with marks set in a throwaway indexer. Verify: each alert comes once, and a second run adds none.

  Run 2026-12-30 with the real refresh and alert jobs, each step twice, on a clone of the local copy whose process could reach this machine only. All four scenarios came out as written, 32 checks: no second run added an alert, and a kept want kept its id. Also seen: a copy too new to be marked waits and alerts once after its mark, RS to Any alerts once for what had no reprint, and an RS that leaves its owner again alerts nobody twice.

  One case differs from "Already listed". While the job still reads a new entry again for a late save, for about 20 minutes, Original to RS did alert both people, once, for a reprint listed just before. `web-notifications` (Only a match already waiting can alert later) already says that such a change counts as made before the entry.

## 3. The interface

- [x] 3.1 Load `better-writing`. Add the three strings of design.md, Decision 7, and `version` to `RuleDraft`, `toInput`, `ruleInputOf`, `fromRule` and the patches. Verify: `rule-draft.test.ts` covers a round trip and that a season or artist without reprints puts the version back to Any.
- [x] 3.2 Load `better-ui` and `better-accessibility`. Add the choice to `RuleForm` and its texts to `RulePreview`. Verify in the browser at 390 and 1440 px, in en, ko and ja, in the dialog and the composer's side sheet: each scenario of "Choosing a rule's version", by keyboard too.
- [x] 3.3 Show the version in `RuleFace` and in the tile's accessible name. Verify in the browser, light and dark, on the list page, Browse, a post's "+N" sheet and the composer: the RS chip and Original are clear of the ratio chip, a rule with 8 members wraps at 390 px, and a screen reader's name says Reprint.

## 4. Copies, export and the API

- [x] 4.1 Check the version in Copy as new list, Copy from a list, Keep a copy, the CSV, share text and the Discord format. Verify: `list-copy.test.ts` and `list-csv.test.ts` cover it, and `/api/v1/lists/{slug}/rules` gives `version` in its answer and its documentation.

  Run 2026-12-30 through the web's own requests: a want list with six rules (RS, Original with a prio, two Any, Original of Cream02, RS of any season) kept each version and each entry's version as a new list and as Keep a copy (`trade.startSide`, then `list.copyInto`). Copy from a list added RS and Original beside an Any rule of the same words, where they stepped back, and a second copy added nothing. A general copy has no rules. The CSV and the Discord format read "any Binary01 FCO (RS)" and "any B107 (Original) (prio JiWoo)", the latter also with the site in Korean. `/api/v1/lists/{slug}/rules` answers `version`, and its documentation lists it as `original`, `reprint` or null.

## 5. Before the release

- [x] 5.1 Walk the whole flow on the local copy with two accounts: each row of Decision 3's table, then change the version, on For you, Browse, a person page, the offer builder and the alert. Verify: every surface agrees.

  Run 2026-12-30 with two accounts: one want list with a member of 107Z for each row of the table, 13 in all, and the other account's originals and reprints on a list each. By the table 10 originals and 9 reprints fit. After a change of version of all 14 rules, two of them in the dialog, 8 and 8. Both times these agreed, member by member where the surface names them: For you, the rings on Browse and the person page, Show my matches, the matches the offer builder adds, both of its pickers, and the rules named beside a match. The alert job told of the same 19 before, of none on the change, and of the same 16 once the copies were listed again on new lists. Can swap was not part of the walk: the want list was alone in its post.
- [x] 5.2 On the local copy, run the web and the worker of the commit before this change against rules with a version, one at a time. Verify: what each does is what design.md, Migration Plan, says, and the next refresh of the new worker corrects it.

  Run 2026-12-30 with the web and the jobs of 835021607.

  - **Old web.** An edit of an RS rule kept RS and added the 239 collections without a reprint as Any. An Any rule or an objekt added by hand beside an RS rule left the RS row, so the list missed originals. A copy of an RS rule was Any. Turn into objekts kept RS.
  - **Old worker.** Its refresh added the same 239 as Any, and its alert job then told both sides of originals of them.
  - **The next refresh of the new worker** corrected all of it; after the old worker the rows were the very ones from before, ids included.
  - **Found and fixed:** the old web moved an RS rule to Cream02 and left its version, and the refresh then wanted the RS of Cream02, which never matches. The refresh now makes such a rule Any.
- [x] 5.3 **Production.** Time before and after, with a local build in which `fetchExactWants` also returns the rows of rules that could take a version: `recountPartners`, `fetchViewer`, Browse with Only matches and You give's picker, for the account with the most wants, the one with the most haves and the one with the most such rule rows; `loadContext` and `pairsSql` for the first four cases of 2.2, with how many of the pairs were already told of; and `readRule` with a version for the rule owner who holds the most objekts. Verify: the median and range are here, and the owner agrees before the release.

  Run 2026-12-31, read-only, load 1.4 to 9.3, as if all 372 rules that can take a version had one. `fetchViewer`, You give's picker, `pairsSql` and `readRule` stay as they are. `fetchExactWants` was the exception. Wall ms from a laptop, median (range); most of it is rows on the way:

  | Case | No versions | All versioned | Slugs joined, still with `DISTINCT` |
  | --- | --- | --- | --- |
  | For you, ordinary account | 2,901 (2,260-3,841) | 8,399 (6,645-11,644) | 4,953 (4,428-6,458) |
  | For you, most haves | 12,394 (8,993-12,853) | 24,202 (22,545-30,199) | 10,710 (7,736-16,493) |
  | Browse, ordinary account | 5,542 (4,809-6,026) | 11,090 (9,873-17,878) | 8,436 (6,480-10,628) |
  | `loadContext`, ordinary run, 2,449 of 7,408 pairs told of | 1,262 (1,112-2,248) | 10,817 (9,058-13,156) | 2,994 (2,808-3,108) |
  | `loadContext`, twelve people, 2,853 of 4,304 told of | 1,401 (1,189-2,074) | 13,815 (13,205-15,779) | 2,184 (2,122-3,022) |

  The form that shipped has no `DISTINCT` and compares bytes. On production, without the stand-in's join, its server time was 1,172 and 980 ms for the two heaviest accounts, against 2,850 and 1,724 for the old read; the real read, from its index alone, should take far less (a like-shaped index gave 200,642 rows in 141 ms). On a local copy with 248,075 versioned rows it returned the same as the old read in 18 cases, 1 to 17,524 slugs over one list up to every versioned list and 500 more. For the 150 lists with the most: 22 against 111 ms for 200 slugs, 100 against 109 for 2,300, 227 against 168 for all 17,524. Not measured: For you and Browse for the account with the most wants, whose ownership read passes 30 s with or without this change.
- [x] 5.4 Update `apps/worker/AGENTS.md` (Want alerts, Want-list rules) with the index probe and the deploy order, and say whether another `AGENTS.md` changed. Run `bun run check` and `openspec validate rule-version --strict`. Verify: both pass.

  `apps/worker/AGENTS.md` has the index probe, the deploy order and what the refresh does with a failed read. No other `AGENTS.md` changed; `packages/api/docs/lists.md` did, under 1.6.
