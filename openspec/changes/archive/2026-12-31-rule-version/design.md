# Design

## Context

See proposal.md for why. What the code and the data say today, and how sure each part is. "Local copy" is `prodcopy`, taken on 2026-12-19: no entry in it has a version, and it has no indexer data. "Production" is the read of task 1.2, 2026-12-30 22:30 UTC.

| Question | Answer | Sure |
| --- | --- | --- |
| How is a rule's want stored? | A `list_entries` row with `rule_id` and no `version`. `ruleEntryDiff` compares slugs only. | Certain: read in the code |
| Who reads `version` from such a row? | Every reader of wants: the ranking, Browse, the offer builder, alerts. None asks who wrote it. | Certain, with one gap: `wantIndexes` keys the rules a match came through by slug alone (Decision 6) |
| Which wins on one list? | An exact version beats Any, whoever wrote either (`lib/exact-wants.ts`). So an RS rule written as it is would silence an Any added by hand. | Certain |
| Would that matter? | In 4,959 places on 55 lists, a rule and an entry by hand want the same collection that can be a reprint. In 835 places two rules do. | Measured, local copy |
| Which collections can be a reprint? | `canBeReprint`: online, tripleS or ARTMS, the five 01 seasons. 6,005 collections. | Certain |
| Which have one? | 4,218 of the 6,005 (70%), by artist and class under task 1.2. The sale still ran, so more will. | Measured, production |
| Where can that be read? | Only in the indexer: `objekt_variant` joined to `objekt`. It held 76,724 reprints, with the sale still running. | Measured, production |
| When is a rule refreshed? | Every 10 minutes, and marks are written every 5. The spec promises 15 minutes. | Certain |
| How many rows could get a version? | 303,470 of the 656,211 rule rows, on 269 lists, if every rule that can (373 of 690) took a version. On the local copy it was 248,075 of 534,849, on 231 lists: the median such list has 426, the largest 6,005; one person has 15,560. | Measured, production and local copy: the most it could be |

## Goals / Non-Goals

**Goals:** the readers of wants stay as they are; a match is at worst missed for some minutes, never made with the wrong version; row ids survive a change of version.

**Non-Goals:** a table or index of its own; the reprint mark in the main database.

## Decisions

The owner confirmed the behaviour in Decisions 2 to 5 on 2026-12-31: what an RS rule wants, that an RS rule matching no reprint can't be saved, which want decides on a list, Skip ones I own by version, and no alerts for copies already listed.

### 1. The version is on the rule and on its rows

`list_rule.version`, nullable text, null being Any, as on `list_entries`. It is part of `ListRuleDef`, unlike `ratio`, because expansion and the worker need it. So `ruleDefKey` and `insertRuleCopies` must carry it, or a copy would turn an RS rule into Any.

`expandRule` gives a version for each slug: null for an Any rule, `reprint` for RS, and for Original `original` where `canBeReprint` holds, else null. Null changes nothing there, since only an original exists, and it keeps more than half of all rule rows out of the versioned reads.

`ruleDef` drops a version when the artist and season can't have reprints, as it drops editions. The input's `version` is optional: absent on `updateRule` keeps the stored one, as `ratio` does, so an old tab can't widen a rule.

### 2. RS wants what has been reprinted, not what could be

One new read in `services/objekt/reprint.ts`, `reprintedSlugs()`: the distinct collections of the copies marked `reprint`. `readRule` narrows an RS rule's collections with it, so covers, owned, can match, the range and See the objekts all follow.

The read takes 1.2 to 5.0 s on production (task 1.2), too long for a dialog that asks again at each choice. So the worker makes it and keeps the answer in Redis, and the API reads it there (the owner, 2026-12-31).

- **What is kept:** `list:reprinted-slugs:1`, a JSON array of the slugs, for 3 hours. Key and lifetime are in `lib/reprinted-slugs.ts` and the read in `services/objekt/reprint.ts`, which both sides import. One `SET` writes it whole, so no reader finds half of it. An empty answer is never kept by the worker.
- **When the worker reads:** at the first RS rule of a run, once however many there are, and never from Redis, since that is how a run learns of a new reprint: it inserts the row, and the row alerts as any new want. A run with no RS rule reads only when the kept set is gone or over an hour old. The dialog then finds a set before the first RS rule exists, for at most one read an hour. Until that first rule is saved, a new reprint can be missing from the dialog for an hour and one run.
- **When the API reads:** only when Redis has none, or can't be reached. It keeps its answer under the same key, so the slow read is made once. An empty one it keeps for a second.
- **The caller passes the set in.** The worker can't import Redis from the API (`import-boundary.test.ts`), and `readRule` refuses an RS rule without a set.
- **If the read fails, or returns nothing,** the run leaves RS rules as they are. An empty answer means the table is being rebuilt. The API can't save from one either: with an empty set an RS rule covers nothing, and such a rule is refused.

*Alternative: want every collection that could be a reprint.* No new read, and it matches the same copies. But the counts would be wrong for good: "RS of every tripleS Double" would say 2,016 where the sale sold 1,127. The tile is what a seller reads.

### 3. A rule with a version steps back

A rule with a version writes no row for a collection that the list wants by hand or through an Any rule. Then "exact beats Any" can stay as it is, and no reader changes.

| On the list | And a rule | The list wants |
| --- | --- | --- |
| By hand, Any | Original or RS | Any |
| By hand, Original | RS | Original |
| By hand, Original and RS | any version | both, with their counts |
| By hand, Original or RS | Any | what is by hand, as today |
| Any rule | Original or RS | Any |
| Original rule | RS rule | both |

One statement keeps it: `dropCovered(tx, listId)` deletes the rows of the list's versioned rules whose collection has a row by hand or from an Any rule. It runs, under the list's lock, after each write that can add such a row: `addToList`, import, both copies, `detachRule`, and the sync of an Any rule. That sync is behind `addRule`, `updateRule` and the refresh, which adds rows too: an Any rule wants a collection again when the owner's last copy of it leaves. The sync of a versioned rule leaves the same collections out.

`list.setCount` and `list.setVersion` insert rows by hand as well, but only of a collection the list already has by hand, so nothing is left to drop.

A copy takes a rule's rows only while the source rule still has the version read a moment before. If it changed in between, the copied rule starts empty and the next refresh fills it.

Nothing runs when an entry by hand is removed. The refresh brings the rule's row back. Until then the list doesn't want the collection, which can cost a match for 10 minutes and can't make a wrong one. A forgotten writer, or an old web process during the deploy, errs the same way.

The row that comes back has a new id. `want_alert_sent` still stops a match already told of, as it does when Skip ones I own brings one back.

*Alternative: let exact beat Any here too.* Up to 4,959 entries people added by hand would stop matching originals, with nothing to show it.

*Alternative: decide when reading.* `fetchExactWants` and the alert query read only rows with a version, so both would need the Any rows too. And the alert query lets a list's versioned collections past its "already told" test, so an Any by hand beside an RS rule would alert twice.

### 4. Skip ones I own goes by the version

For a rule with a version, `heldSlugs` also reads each held copy's mark and mint time, and counts a copy only when its `copyVersion` is the one wanted, or any copy where the want is null. A copy too new to be marked counts as neither, so an RS rule wants an objekt up to about 35 minutes after its owner bought the RS.

On production 309 of the 373 rules that could take a version skip what is owned. Going by collection instead, an owner of the original would find that an RS rule skips the very objekt they are after.

### 5. Changing the version keeps the rows

`ruleEntryDiff` compares slug and version and gives a third answer, the rows to update. They are updated in place, in batches, as Set version does, so ids and `want_alert_sent` stay valid:

- An objekt wanted before and after is not a new want, so nobody is alerted about copies already listed. Alerts for later listings follow the version, and `toldOf` already says which version an Any alert was about.
- An objekt wanted only since the change is a new row, and alerts. Any to RS does this for what the owner holds as an original; RS to Any for what had no reprint. That is what adding a rule does today.

`updateRule` takes `lockList` before it updates the rule, and the refresh before it syncs any rule, since an Any rule's sync drops rows of the others. Everything else locks the list first, so the other order could deadlock. `deleteRule` takes it too: its cascade and a `dropCovered` delete the same rows, not always in the same order.

The indexer is read before the lock. So a request that names no version checks under the lock that the version it keeps is still the one it read, and starts over if not.

### 6. Two readers do change

**The alert query.** For each pair already told of, `pairsSql` tests `(want list, slug) IN (every row with a version)`. Postgres hashes that set while it expects it to fit in `hash_mem`: with the default 8 MB, which production has too, up to 174,762 rows. Past that it reads the whole set for each pair. On the local copy, with rule rows as a stand-in:

| Versioned rows | Plan | Time |
| --- | --- | --- |
| 160,000 | hashed | 109 ms for 20,000 pairs |
| 248,000 | read for each pair | 2,818 ms for 200 pairs |

That is 14 ms a pair, so 1,000 pairs already told of add 14 s to a job that runs every 5 minutes. How many a run meets is not known. The 50 largest of the 312 rules hold 175,467 rows, so 50 owners' choices are enough, and the plan would change on the day statistics are gathered, not on a deploy. The test becomes `(EXISTS (… list_entries_version_idx …)) IS NOT TRUE`, one index probe for a pair: 50,000 probes of the like-shaped `list_entries_list_objekt_uniq` took 80 ms warm. This ships in the worker, before any rule can have a version.

Pairs of a versioned want that were told of still leave the query and are dropped in `judge`. Today those are few. At most 460,945 of the 3.63 million rows of `want_alert_sent` (13%) would be of that kind.

**The rule named beside a match.** `ruleRows` in `wantIndexes` becomes keyed by match key. Otherwise a reprint could be shown as matched through the Original rule beside the RS one.

**`fetchExactWants`.** It read every versioned row of the lists asked and filtered in JS. Timed on production as if all 372 rules had a version (task 5.3), that was about 200,000 rows for one For you, and 190,405 for an ordinary alert run that needed none of them. The cost is the rows sent, not the read. So the asked slugs are joined in as an array, without `DISTINCT`, since `exactWantsOf` drops repeats, and compared under `COLLATE "C"`, or Postgres sorts both sides by language. `= ANY(slugs)` stays out: it took 42 to 69 ms to find nothing, against 2 to 6 ms joined. Joining (list, slug) pairs took 348 to 974 ms.

### 7. The interface

Version is a `ChipGroup` in `RuleForm`, after Edition, which the composer's side sheet shares. `ReprintChip` and `objekt_original` are the labels. `artistPatch` and a change of season put it back to Any when it no longer applies.

On a tile the mark stands after the name, before the ratio chip, in `RuleFace`, which the list page, Trade and the composer all use. `ruleLabel` and `ruleLine` add it to the full wording and to the English lines, the latter with the same " (RS)" and " (Original)" as an objekt has in the Discord format.

| | en | ko | ja |
| --- | --- | --- | --- |
| `rule_version_rs` | Only objekts with a reprint, future ones too. | 앞으로 나올 것도 포함해 Reprint가 있는 것만 찾습니다. | 今後出るものも含め、Reprintがあるものだけが対象です。 |
| `rule_no_reprints` | No reprint matches this rule yet. | 아직 이 규칙에 맞는 Reprint가 없습니다. | このルールに当てはまるReprintはまだありません。 |
| `rule_skip_owned_version` | Skips only the ones you own as {version}. | {version}로 보유한 것만 제외합니다. | {version}を持っているものだけを除きます。 |
| `rule_faded_version` | Faded = you own it as {version}, so the rule skips it. | 흐린 것 = {version}로 보유 중이라 규칙이 제외합니다. | 薄い表示 = {version}を所持しているためルールが除外しています。 |
| `rule_faded_version_theirs` | Faded = they own it as {version}, so the rule skips it. | 흐린 것 = 소유자가 {version}로 보유 중이라 규칙이 제외합니다. | 薄い表示 = 持ち主が{version}を所持しているためルールが除外しています。 |

`rule_version_rs` shows under the choice while RS is picked. `rule_no_reprints` takes the place of `rule_no_collections` for an RS rule. `rule_skip_owned_version` takes the place of `rule_skip_owned_desc` while a version is picked, with Original or RS in every language. `rule_faded_version` takes the place of `rule_faded_note` under the objekts of a rule with a version, and `rule_faded_version_theirs` its twin for a visitor. `filter_version`, `want_version_any` and `want_version_name` exist.

## What does not change

- **Remove what I get in trades** takes only entries by hand. A received RS leaves an RS rule through Skip ones I own; a received original leaves it alone.
- **The CSV and import.** A rule stays one line of text that import does not read.
- **Old tabs** show no version on a rule and count right, since the rows decide.

## Risks / Trade-offs

- [Many rules take a version and the alert job slows down] → Decision 6, timed before release (tasks 2.2 and 5.3).
- [`reprintedSlugs()` is slow: it reads every reprint, and the set only grows] → the worker makes the read and the API takes the kept set (Decision 2). Only when the worker has been down for 3 hours, or Redis is, does someone wait for it.
- [The dialog says "78 can match" and the tile "76 objekts", when 2 are wanted by hand] → accepted. The dialog's preview does not know the list.
- [An RS rule can't be saved before the first reprint of what it describes] → accepted: it would show 0 objekts.
- [Any to RS on a wide rule alerts sellers of the RS of everything the owner holds as an original] → as many alerts as adding that rule would send, and each seller is told once.

## Migration Plan

One migration: `list_rule.version` with a check on its two values, and a `lock_timeout` as in the last ones. The table has 690 rows, so there is no rewrite and no index.

One release, in this order:

1. **Migration.** The web and worker that run then never name the column.
2. **Worker**, seen running before step 3. The old one compares slugs only: it would add the rows an RS rule leaves out, as Any, and match and alert for originals.
3. **Web.** From here a rule can have a version. An old web process still serving can add such rows too when it saves a rule; the next refresh corrects them. An RS rule it moves to a season without reprints becomes Any at that refresh.

To go back, put the old web back alone and leave the worker and the column. Versions chosen still match. The old web shows none, and copies such a rule as Any. The worker goes back only once no rule has a version.

## After the deploy

- After a day, read-only: how many rules have each version and how many rows, the alert job's time against before, that no match alerted twice, and Sentry.
- One RS rule against `objekt_variant`: every collection it wants has a marked copy, and none is missing.
- A native reader checks the ko and ja strings.
