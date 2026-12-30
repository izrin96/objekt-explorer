# Design

## Context

See proposal.md for why. What the code does today:

- **A want is a collection slug.** An entry of a want list has `collection_slug` and no `objekt_id`. Every place that compares it with a copy compares slugs, in SQL or through a `Map` keyed by slug.
- **A copy on Trade is always a token.** Only lists bound to a profile take part, and those hold tokens. The version of a token is in the indexer: a row of `objekt_variant`, written by the worker's reprint job (`apps/worker/src/job/reprints.ts`) every 5 minutes, for copies minted at least 15 minutes ago. The job writes the rows of a span first and its cursor in Redis after.
- **Three verdicts carry all of Trade:** `recount` (`packages/api/src/lib/trade-rank.ts`) for For you, Can swap, person pages, chat cards and the prefill; the viewer's `SlugIndex` (`lib/trade-viewer.ts`, `lib/trade-feed.ts`) for Browse, rings, near matches and picker tags; `selectAlerts` (`apps/worker/src/lib/want-alert-match.ts`) for alerts. Offers have their own reads by slug (`services/offer/`).
- **`original-and-reprint-price` comes first.** It adds `list_entries.version` (nullable text, `original` or `reprint`), `canBeReprint`, and the version in text and files, all closed to want lists. `reprint-marks-and-filter` adds `ObjektVersion` and `OBJEKT_VERSIONS`.

## Goals / Non-Goals

**Goals:** one rule, in one pure function, used at every verdict; the heavy SQL joins unchanged; nothing to see and almost nothing extra to read while no want is exact; an exact alert that is neither lost nor sent twice.

**Non-Goals:** a version on rules, Compare, Market floors or `/activity`; the reprint mark in the main database; a new table.

## Decisions

### 1. The rule and the match key

In `packages/lib/src/reprint.ts`, beside `canBeReprint`:

- `copyVersion({ reprint, mintedAt }, undecidedSince): ObjektVersion | null`: a marked copy is `reprint`; an unmarked one minted before `undecidedSince` is `original`; an unmarked one minted since is `null`, undecided.
- `UNDECIDED_MS` = 25 minutes. The API passes `now - UNDECIDED_MS`. The worker passes the reprint job's own cursor (Decision 6).
- `wantKey(slug, version)`: the slug alone for Any, `slug#original` or `slug#reprint` for an exact want.
- `copyKeys(slug, version)`: the keys a copy answers: `[slug]` when undecided, else `[slug, slug#<version>]`.

A want fits a copy when `copyKeys` holds its `wantKey`. Strictness, Any and the undecided copy all come from this. An entry that names no copy has no version, so it answers Any only.

*Alternative:* pass a version beside each slug and compare it at every call. That is about thirty comparisons, each able to forget the undecided case.

### 2. Exact beats Any on one list

The writes keep Any and an exact version apart (Decision 8), but a rule adds Any rows of its own, and an old web process can add one during a deploy. So every read of wants applies one rule: where a list has an exact entry for a collection, its Any entries for it are left out. Other lists are not affected.

*Alternative:* let the rule widen the want. Then an owner with a rule on the season could never ask for one version by name.

### 3. The wanted version is looked up, not joined

The joins of `fetchTradeCandidates`, `matchesIndex` and `pairsSql` stay on slug, as a superset, with the text that was tuned for the planner. One new read, `fetchExactWants(listIds, slugs)` in `packages/api/src/services/list/exact-wants.ts`, gives the exact versions by list and slug from `list_entries WHERE version IS NOT NULL`. It imports only the database, so the worker can load it.

It needs a partial index, `(list_id, collection_slug, version) WHERE version IS NOT NULL`, which is empty until owners choose versions. `original-and-reprint-price` builds it as `list_entries_version_idx`.

Copies are looked up the same way. `fetchHoldings` already reads each token's row by key, so it also returns `mintedAt`. `reprintsAmong` then runs only for tokens of collections in the answer of `fetchExactWants`. With no exact want in play, the cost is one probe of an empty index.

*Alternatives:* `version` in the JSON of `they_want` changes the row width of the read most sensitive to estimates. The reprint flag copied into the main database would have to follow the job's corrections.

### 4. Where each verdict becomes per version

| Verdict | Today | Change |
| --- | --- | --- |
| For you, Can swap, person page, chat card, prefill | `recount`, by slug | Runs its two loops per want key and merges the results into one `Match` per slug, whose `swapPairs` keeps apart which lists fit which. `myWants` and `MyHaves` are keyed by match key. A key with no copy that fits gives no match and no `Dropped`, so nothing hints at it. |
| Browse, rings, Only matches, list matches | `index.has(entry.slug)` | `listsFor(index, entry)`: a copy tries its `copyKeys`, a want its `wantKey`. The want indexes of `Viewer` are keyed by `wantKey`, the have indexes hold a list under every key of its copies. `matchIndexOf` gives plain slugs to the SQL. |
| Near matches | `nearOf` | The same keys, and an entry that matches is skipped first: a copy can answer Any on one list and RS on another. |
| Picker tags | `pickerTags`, per slug | Per copy. A tag is under the slug, or under each copy's own id when they differ (`slug#any` for an ask for any copy). |
| Profile | `fetchProfileMatches`, slugs | Returns want keys; `CollectionView` tests each copy with `copyKeys`. |
| Market | `fetchMarketMatches`, slugs | For exact keys only, reads the tokens of the counted listings and drops collections with no copy that fits. Still returns slugs, so the web does not change. |
| Offers | reads by slug | Decision 5. |
| Alerts | `judge` | Decision 6. |
| Received objekts | `receivedRows` | Decision 7. |

`FeedEntry` gains `version` on a want, `undecided` on a copy, and `covered` on a rule's entry that Decision 2 leaves out: it stays in the rule's tile and answers no key. `stackEntries` groups wants by `wantKey`, which gives the two tiles, and `PreviewItem` gains `version`. A post card in a chat gains `versions` beside its items, optional because an old web process answers without it; the share image of a post shows no version. `fullSide` must then count `matched` in tiles, not slugs: the Matched tab stops paging when it has drawn that many. A stack of copies is ringed when one of them fits.

`computePostEntries` reads which of its tokens were minted since the threshold (`mintedSince`, beside `reprintsAmong`). A cached entry stays undecided until its cache ends, at most 15 minutes more. That errs to no match, never to a wrong one.

Cache keys: `trade:post:7`, `trade:have-lists:3`, `trade:person:14`, `trade:mutual-people:14`, `trade:mutual-count:12`, `trade:oneway-people:11`. `trade:counts` counts posts by collection and stays.

The SQL cut to `CANDIDATE_LIMIT` ranks by slug, so a person whose only overlap is the other version can take a place. Accepted: they are dropped after the read, as people who sold their copy are today.

### 5. Offers

Every give names a token, so every check knows its version.

- **Send check:** `wantedOn` and its callers return the want keys. `unwantedGives` tests the copy. `givesWanted` does the same for the message request.
- **"Not on your wants":** the SQL in `fetchOffers` keeps its `EXISTS` by slug. For the gives that pass and whose collection the reader wants exactly, `fetchExactWants` and the hydrated copy decide in JS. `suggestsWantedOnly` reads the result.
- **You give's picker:** kept collections stay slugs. The sender's copies of exactly wanted collections are read once, and those that do not fit become a `NOT IN` of token ids in the `where` that `ownedGroupPage`, `ownedPage` and `copiesRead` already take. Pages, counts and the cursor then come out right. Dropping them after the read would leave short or empty pages.
- **Counts and ratios:** `wantCounts` and `wantRatios` are records keyed by slug. An exact want goes in under its want key, and the web reads `slug#<version>` before `slug`. The picker marks a copy that is `undecided`, which counts as Any here as it does at Send. An old tab finds nothing for it and shows no warning. `giveUnits` and `giveMarks` count per key.
- **Prefill:** `myCopies` and `itemsOnLists` keep the copies that fit the match's wants; `Match` gains the keys it matched through.
- **An ask for any copy** can't promise a version. `anyCopyItem` already says when every copy it can bring is a reprint. For an exact want the prefill takes the item only when every copy it can bring is of that version; else the match is counted as left out. The asker can still pick it.

*Alternative for any copy:* a version on the ask itself (`offer_item`, the trade leg, the substitute check, the card). It is a feature of its own, and it would tell the asker what a list with hidden serials holds.

### 6. Alerts: neither lost nor sent twice

`pairsSql` keeps its joins. `loadContext` adds, for the pairs' want lists and slugs: `fetchExactWants`, `reprintsAmong` for the tokens on them, and their rows of `want_alert_sent`. `judge` splits a group's pairs by its wants: those that fit, those that are undecided, and the rest, which it drops.

**The threshold is the job's cursor.** The run reads the cursor first and `objekt_variant` after. The job writes rows before the cursor, so an unmarked copy below the cursor is an original. State gains `decidedUntil`, the highest cursor seen; the threshold is the larger of the two, or `REPRINTS_FROM` with neither. A lost or rewound cursor so never undoes a decision. The same threshold goes to `mutualPartnerIds` and `recountPartners`: with the clock's 25 minutes, a copy just marked would fail Can swap and wait for the next change.

**Waiting.** `selectAlerts` and `selectUnhides` return the undecided pairs beside `unowned` and `notMutual`, and they go to `want_alert_waiting` with the same 24 hours.

**The retest.** Each run reads the objekts minted in `[previous decidedUntil, new decidedUntil)` that waiting people hold, and adds them to the `gains` of `fetchObjektChanges`. `fetchTouched` makes them couples, and `loadDue` reads those matches again. This covers the direct match and a Can swap test that needs the copy, in both directions.

**What was sent.** An alert writes the plain slug, as today, and also `slug#<version>` for each version among its copies that fit. An Any want is stopped by the plain row, an exact one only by its own. `pairsSql` therefore skips its `NOT EXISTS` on `want_alert_sent` for a want list with an exact entry for the slug, and `judge` applies the exact rows. `recordAlerts` counts an alert as fresh when one of the keys that stop it was inserted.

An Any alert writes version rows too, so a want set from Any to a version is not told again of the same copies. It looks its copies' versions up when it is written (`versionsAskable`), and a copy with no version yet gets `slug#<token id>`, which counts as told once the copy is marked. A plain row from before the first sale, with no version row beside it, counts as Original: there were no reprints to tell of.

Proof, for an undecided copy with mint time `t`:

1. *Not lost.* It was undecided in run N, so `t >= C(N)`, where `C` is `decidedUntil`, which never falls. Let M be the first run with `C(M) > t`. Then `C(M-1) <= t < C(M)`, so the copy is in M's window. Its match has a waiting row from an earlier run, so M reads it again, now decided. If M fails, the state is not saved either, because `recordRun` writes both in one transaction, and the next run has the same window. If the match then waits for another reason, that reason's own signal brings it back.
2. *Not removed early.* `settledOf` takes alerted groups off the waiting table. A group can alert through one copy while another is undecided, and a due row is not added again. So `settledOf` leaves out every match still in the run's waiting list.
3. *Not sent twice.* The sent rows, the notification and the waiting rows are written in one transaction, under the run's advisory lock. A later run finds `slug#<version>`.
4. *Not sent wrongly.* An undecided pair never alerts, and a decided one that does not fit is dropped.

Limits, as today's 24-hour rule sets them: a reprint job that stands still for over 24 hours loses the alert, and a version corrected later alerts nobody again. An alert sent between the first sale and release B wrote only the plain row, which can't say which version it told of, so a want set to a version later can be told once more of a copy listed again. Its seller can be told once more too, without listing anything, when that change adds an entry (Both, or a higher count), since a new entry is read as a new want. Three more cases are left as they are. A copy Cosmo itself marks within minutes of its mint alerts when the cursor passes the mint, up to 20 minutes after the mark, not in the next run. A waiting copy that turns out to be the other version keeps its row for the rest of its 24 hours, so an owner who chooses that version in that time is told of it. And when Any was told of a copy still without a version, a second copy already marked can alert the version chosen since, although the first may turn out to be the same one.

*Alternatives:* reading every undecided waiting row in each run needs a new column and more reads. Relying on the six-hour pass delays the alert by up to six hours.

### 7. Received objekts

`removeReceived` locks the lists as it does now. When one of them has an exact want for a delivered collection, it reads the version of `coalesce(verified_objekt_id, objekt_id)` for those legs, and `receivedRows` takes the oldest row of the exact version, else the oldest of Any. With no exact want there is no indexer read under the lock. `stillWantedOn` and `dropReceived` use the same function, and `WantedOn` gains `version`, which Remove sends back. An old tab sends none, and only Any rows go.

### 8. Writes

- **`list.setVersion`**, new, with `{ slug, collectionSlugs, version }` or `{ slug, collectionSlugs, original, reprint }`. Both forms state the end result, so a repeat changes nothing. Under `lockList`, a pure `versionChange` in `lib/want-count.ts` returns the ids to update, remove and add. Rows are updated in place: a new id would count as a new want and alert sellers again. An added row copies the newest `createdAt` and the highest ratio, as `countChange` does. It returns how many it skipped.
- **`list.setCount`** keeps `collectionSlugs` for Any and gains `original` and `reprint` arrays of slugs. An old tab that sends an exact tile's slug gets today's refusal `list_count_entry`. Over 20 together is refused with `list_count_versions`.
- **`list.addToList`** gains `version`. `fitWants` works by want key, turns Any rows into the exact version asked for, and adds no Any beside an exact one.
- **Import and copies** go through `planImport` and `buildCopyRows` with the version, where `original-and-reprint-price` closes them to want lists. They never change a row that is there.
- All of them share one pure test of "is there an exact version here", so the rule of Decision 2 holds for new rows too.

### 9. UI

- **`SetVersionDialog`** (`apps/web/src/features/list/set-version-dialog.tsx`) is built as `SetCountDialog` is, on the same `Dialog` and `NumberField`, with the `RadioGroup` of `components/ui`. It is opened through `use-entry-dialogs.ts` and `use-side-dialogs.tsx`. It is a dialog of its own because Set count acts on a tile, and this acts on a collection.
- `wantTiles` groups by `wantKey`. A tile shows `ReprintChip`, or Original in the same place and size.
- `AddToListDialog` shows the choice when the chosen list is a want list and `canBeReprint` holds for an objekt.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `want_version_set` | Set version | 버전 설정 | バージョンを設定 |
| `want_version_desc` | Only copies of this version will match. Any matches both. | 선택한 버전만 매칭됩니다. ‘상관없음’은 두 버전 모두 매칭됩니다. | 選んだバージョンだけがマッチします。「どちらでも」は両方にマッチします。 |
| `want_version_any` | Any | 상관없음 | どちらでも |
| `want_version_both` | Both | 둘 다 | 両方 |
| `want_version_both_limit` | Both together can be {max} at most. | 두 버전을 합해 최대 {max}장입니다. | 両方合わせて{max}枚までです。 |
| `want_version_leaves` | {count} can't be a reprint and won't change. | {count}개는 Reprint가 없어 그대로 둡니다. | {count}件はReprintがないため、そのままです。 |
| `want_version_success` | Version updated | 버전을 업데이트했습니다 | バージョンを更新しました |
| `want_version_skipped` | {count} skipped | {count}개를 건너뛰었습니다 | {count}件をスキップしました |
| `want_version_error` | Couldn't update the version | 버전을 업데이트하지 못했습니다 | バージョンを更新できませんでした |
| `want_version_too_many` | Set version takes up to {max} objekts at once. You selected {count}. | 한 번에 오브젝트 {max}개까지 설정할 수 있습니다. {count}개를 선택했습니다. | 一度に設定できるのは{max}個までです。{count}個を選択しています。 |
| `want_version_add_any` | {count} can't be a reprint and will be added as Any. | {count}개는 Reprint가 없어 ‘상관없음’으로 추가됩니다. | {count}件はReprintがないため、「どちらでも」で追加されます。 |
| `want_version_turned` | {count} changed to {version} | {count}개를 {version}(으)로 바꿨습니다 | {count}件を{version}に変更しました |
| `want_version_name` | {name}, {version} | {name}, {version} | {name}、{version} |
| `api_errors_list_count_versions` | Original and RS together can be {max} at most. | Original과 RS를 합해 최대 {max}장입니다. | OriginalとRSは合わせて{max}枚までです。 |

`filter_version`, `objekt_original` and `objekt_reprint` come from `reprint-marks-and-filter`. Discord output and the CSV stay English in every locale, and need only the version on the want rows they read.

## Risks / Trade-offs

- [The matching reads are hot] → The large SQL does not change, and the new reads are by key and mostly empty. Tasks 3.5 and 4.6 time them on production, read-only, before release.
- [Web and worker disagree for up to 10 minutes about a new copy: the web counts from the mint time, the worker from the cursor] → The alert opens a page that already shows the match, or comes after the web does.
- [The reprint job is late, and after 25 minutes the web takes a new reprint for an original] → Accepted, as `reprint-marks-and-filter` accepts for its filter. Alerts are not affected.
- [A stale tab after release C reads no exact want on a profile or in the picker] → It shows fewer matches until a reload.
- [`apps/worker/src/job/want-alerts/context.ts`, `want-alert-match.test.ts`, `apps/worker/AGENTS.md` and the trade composer were just changed by `honest-post-kinds` (`swapPair` through `holdsSomethingSql`)] → Those edits are on `main` in 705dd2d6. Start from it, and keep `swapPair` as it is.
- [Requirements of `original-and-reprint-price` are not in the main specs yet, and its draft may still change] → The deltas here are exceptions to them by name. No mark without a copy is copied from its draft and must be compared again before archiving.

## Migration Plan

No migration: `original-and-reprint-price` brings the column and the index of Decision 3. Three releases, each safe alone:

- **A. Matching and the writes** (groups 1 to 3 and 5), web. Nothing on a page can choose a version yet, so every version is still null and users see no change. The writes are here, not in C, so that a rolled back C still copies exact wants correctly and adds no Any beside them. The one web reader of an imported file's `version` column for a want list comes with C, or a file could make an exact want before the alerts and the pages know one.
- **B. Alerts** (group 4), worker, which also brings Can swap by version to the job and received objekts by version to the trade verifier. Still no change to see.
- **C. The choice** (group 6), web. From here an owner can make an exact want, and all of A and B respects it. C is not deployed before B is seen running on the server.

During a deploy of C, an old web process can add Any beside an exact want; Decision 2 covers the reads, and the next Set version cleans it. C can be rolled back alone: matching still respects the versions chosen. Until C is back, the pages show no version, Set count refuses an exact want (it sends plain slugs, which mean Any) and an import into a want list reads no version. No row is lost. Rolling back A or B once exact wants exist makes them match as Any, so roll C back first and only then the others.
