# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). Production is read-only: no task writes to it. The local database is the one in `.env.local`. A timing on production needs the owner's go-ahead, runs with `PGOPTIONS='-c default_transaction_read_only=on'`, and is written down here with the median and the range. Do not add a changelog entry: the owner has not announced RS yet.

Groups 1 to 3 and 5 are release A, group 4 is release B, and group 6 is release C (design.md, Migration Plan). A task is ticked on `main` when its release is there. Start only when `original-and-reprint-price` is live and archived.

## 1. The rule

- [x] 1.1 Compare this change with the archived `original-and-reprint-price`: the names `list_entries.version`, `canBeReprint` and `ObjektVersion`, the places it closes to want lists, and the text of "No mark without a copy". Check, read-only, that `list_entries_version_idx` exists on production and that `ANALYZE list_entries (version)` was run after it (`pg_stats` has a row for the column). Verify: each difference is corrected in this change, and `openspec validate want-a-version --strict` passes.
- [x] 1.2 Add `UNDECIDED_MS`, `copyVersion`, `wantKey` and `copyKeys` to `packages/lib/src/reprint.ts`. Verify: `reprint.test.ts` covers a marked copy, an old and a new unmarked one, one minted exactly at the threshold, and each want against each copy, nine pairs in all.
- [x] 1.3 Add `fetchExactWants` (`packages/api/src/services/list/exact-wants.ts`), and beside it in `lib/` the pure function that leaves out the Any entries an exact one covers. Verify: a unit test covers a rule beside an exact want, two lists, and both versions on one list; the worker's import-boundary test passes; `EXPLAIN` on a local copy shows an index-only scan.

## 2. For you, Can swap and offers

- [x] 2.1 Return `mintedAt` from `fetchHoldings`, and make `recount`, `MyWant`, `MyHaves` and `Match` work by want key (`lib/trade-rank.ts`). Verify: `trade-rank.test.ts` passes unchanged for Any wants, and new tests cover: the wrong version gives no match and no `Dropped`; both versions give one match; an undecided copy; Can swap through one version only; an entry that names no copy.
- [x] 2.2 Use `fetchExactWants` and `reprintsAmong` in `recountPartners`, with an optional `undecidedSince` that `mutualPartnerIds` passes on. Bump the four people and count keys of design.md, Decision 4. Verify: on a local copy with rows set by hand, For you, a person page, Mutual and a chat match card agree on each scenario of "Every match follows the version".
- [x] 2.3 Judge gives by version in `wantedOn` and its callers, `givesWanted`, `unwantedGives` and `fetchOffers` (`services/offer/`). Verify: `offer-recipient-rules.test.ts` covers the refusal, the countered ask and both versions wanted; on a local copy, "Not on your wants" shows on the reprint only, and a send is checked up to the request.
- [x] 2.4 Narrow You give's picker by token (design.md, Decision 5) and key `wantCounts`, `wantRatios` and `tags` by version; read them so in `post-choice.ts`, `offer-picker-grids.tsx` and `giveUnits`. Verify: `post-choice.test.ts` and `offer-ask.test.ts` cover two versions with different counts and ratios, and a record with slugs only; on a local copy, a profile with 300 copies pages through with no short page and no copy twice.
- [x] 2.5 Prefill by version: `myCopies`, `itemsOnLists`, and an ask for any copy only when every copy it can bring fits. Verify: `offer-prefill.test.ts` covers the three scenarios of "Asking for any copy and an exact want", and a set that holds the wrong version.

## 3. Browse, near matches, profiles and Market

- [x] 3.1 Key `Viewer`'s indexes by match key in `fetchViewer` and `computeHaveIndex`, and add `listsFor` to `lib/trade-viewer.ts` in place of each `index.has(entry.slug)`. Bump `trade:have-lists`. Verify: `trade-feed.test.ts` and the other tests that use the viewer pass unchanged for Any, and a new `trade-viewer.test.ts` covers `matchIndexOf`, `narrowViewer`, `ruleMatchesOf`, a near match with the wrong version, a copy that matches one list and would be near on another, and `pickerTags` with two versions.
- [x] 3.2 Give `FeedEntry` its `version`, `undecided` and `covered`, read `mintedSince` in `computePostEntries`, stack wants by want key, and count `matched` in tiles in `fullSide`. Bump `trade:post`. Verify: `trade-feed.test.ts` covers the two tiles, a mixed stack of copies, Only matches, a covered rule entry, and a Matched tab that ends when both tiles are drawn.
- [x] 3.3 Return want keys from `fetchProfileMatches` and test each copy in `CollectionView`; filter exact keys in `fetchMarketMatches` by the counted listings' copies. Verify: on a local copy, "Show my matches" on a profile and on Market follows the scenarios of "Wants and Market", and with only Any wants the same objekts show as before.
- [x] 3.4 Read received copies by version: `receivedRows`, `lowerCounts`, `stillWantedOn` and `dropReceived`, with `version` on `WantedOn` (design.md, Decision 7). Verify: `want-count.test.ts` covers exact first, then Any, the other version, an undecided copy, two legs of two versions, and an accepted different copy; on a local copy, the trade page line and its two actions follow `specs/web-verified-trades/spec.md`.
- [x] 3.5 Time on production, read-only, before and after, with a heavy user: `recountPartners` for all lists, the Browse feed with Only matches, `fetchViewer`, a cache miss of `computePostEntries` on the largest list, and You give's picker. Verify: the numbers are here, and no read is slower than its own spread; the owner agrees before release A.
  - Measured 2026-12-29 (before 09:14 UTC), from a laptop, in ms, main → branch. W is the account with the most wants (24k), H the one with the most haves (19k). The server has 2 cores. Rounds started at a load below 8; the round marked * is the one in which the server got busy.
    - `recountPartners`: W 11842/13388/15379 → 10114/10844/8744/12776/21305*; H 4891/5850/8773 → 5039/4701/4383/9689/8280*.
    - `fetchViewer`: W 910/889/854 → 1064/976/876/953/1773*; H 1408/1311/1415 → 1474/1479/1487/1876/1465*.
    - Browse feed, Only matches: H 27438/21941/20135 → 16757/16802/14623/16879/16066*; W 22087/22081/24992/22035/20451 → 24268/30185/24641/28135/16480/37059*, and one round hit the 40 s statement timeout with the load at 18 right after it.
    - `computePostEntries` on a cache miss (3,216 entries): 731/997/1002 → 1218/935/793/1451/1033*.
    - You give's picker: 2751/3953/2602 → 3287/2732/3223/2984/3602*.
  - Statements per feed read go from 35 to 40 for W and 34 to 39 for H; the others gain at most one. Inside Postgres the added version and mint-time lookups take 1 to 5 ms each; the rest of their time is the laptop's connection.
  - Not settled: W's feed. Its rounds overlap, but the branch's median is higher (26 s against 22 s) and the timed-out statement was not captured. The load stayed at 20 and above for minutes after the last round, with no timing process running. The owner chose on 2026-12-29 not to time it again, since the server is rarely quiet (someone keeps scraping the site).
  - Production had no exact want yet, so the extra work for exact wants is not in these numbers.
- [x] 3.6 Check release A as a whole on a local copy where no want has a version. Verify: the answers of For you, Browse, a person page, the picker and Market are the same as those of `main` for the same user.

## 4. Alerts

- [x] 4.1 Add `decidedUntil` to `State` and `parseState`, and read the reprint job's cursor before `objekt_variant`, with the key exported from `lib/reprint-db.ts`. Verify: `want-alert-state.test.ts` covers a state without the field, a cursor that is missing, unreadable or lower than before, and that the threshold never falls.
- [x] 4.2 Load exact wants, versions and sent versions in `loadContext`; let `pairsSql` skip its `NOT EXISTS` for lists with an exact entry. Split pairs in `judge`, return the undecided ones from `selectAlerts` and `selectUnhides`, and keep `swapPair` as `honest-post-kinds` left it. Verify: `want-alert-match.test.ts` covers fits, undecided, wrong version, one group with a decided and an undecided copy, a rule beside an exact want, and both directions; the tests there today pass unchanged.
- [x] 4.3 Write the version rows of `want_alert_sent` beside the plain one, take an alert as fresh by the key that stops it, and leave waiting matches out of `settledOf`. Verify: tests cover each step of the proof in design.md, Decision 6, that needs no database, one alert for both versions in one run, a second version later, and Any set to RS.
- [x] 4.4 Read the objekts minted between two cursors that waiting people hold, and add them to the gains of `fetchObjektChanges`. Pass the threshold to `mutualPartnerIds`. Verify: a test covers the window's two ends; `EXPLAIN` uses `idx_objekt_minted_at`.
- [x] 4.5 Run the job on a local copy through each scenario of `specs/web-notifications/spec.md`, with a test copy minted now: before the mark, at the mark, a run that fails between the two, a cursor set back, and Can swap through a new copy. Verify: each exact alert comes once, within two runs of the mark, and a third run adds nothing.
- [x] 4.6 Time `pairsSql` and `loadContext` on production, read-only, before and after, with one ordinary run, twelve people, the busiest recipient and the busiest partner. Verify: the numbers are here, and the owner agrees before release B.
  - Measured 2026-12-29 (before 09:14 UTC), from a laptop, three rounds each, in ms, main → branch. Both returned the same rows every time.
    - Ordinary run: pairs 718/1058/1043 → 739/904/1085, context 306/293/304 → 402/301/317.
    - Twelve people (14,229 due): pairs 2061/4955/1985 → 1713/1954/1644, context 1116/874/981 → 957/1096/867.
    - Busiest recipient (12,462 due): pairs 2134/1764/1683 → 2012/2507/1418, context 1033/909/843 → 883/1148/752.
    - Busiest partner (50,394 due): pairs 2971/3596/2922 → 4762/3532/2774, context 467/370/577 → 371/475/373.
  - Production had no exact want yet, so the reads that only an exact want causes were timed on the local copy only. The owner went on with release B on 2026-12-29 after seeing them.

## 5. Setting a version

- [x] 5.1 Add `versionChange` to `lib/want-count.ts`, and `version` to `countChange` and `fitWants`. Verify: `want-count.test.ts` covers Any to one version, to both and back, a repeat, ids and `createdAt` kept, the ratio, 20 across versions, a count over 20 from before, Any beside an exact version, and Any turned while adding.
- [x] 5.2 Add `list.setVersion`, the two arrays of `list.setCount`, and `version` on `list.addToList` (`schemas/list.ts`, `routers/`, `services/list/entries.ts`), all under `lockList`. Verify: schema tests cover the inputs an old tab sends; on a local copy, an ineligible collection, a have list and a rule-only collection write nothing, and two requests at once leave a valid list.
- [x] 5.3 Open copies, import, the CSV, the Discord format and the `/api/v1` entry to want lists, where `original-and-reprint-price` closes them, by the rule of "Versions in copies and imports of want lists". Verify: `list-import.test.ts` and `list-copy.test.ts` cover Any beside an exact version, in the file and on the list; an export imported into an empty list gives the same list; the public schema test covers `version`.
  - The web's import screen reads the column for a want list only from release C (design.md, Migration Plan).

## 6. The interface

- [x] 6.1 Group `wantTiles` by want key, and show the label and the accessible name on want tiles: list page, select bar, composer preview, All objekts, and a post's Wants in every place that shows one. Verify: `want-tiles.test.ts` covers two versions; on a local copy at 1440 px and 390 px, light and dark, the label is clear of the count and the ratio chip, and a screen reader reads Reprint.
- [x] 6.2 Add `SetVersionDialog` and its action to the tile menu and the select bar, on the list page and in the composer, with the strings of design.md, Decision 9, in en, ko and ja. Verify on a local copy, by keyboard and with a screen reader: each scenario of "Set version", "Both versions with their own counts" and "Set version on several collections"; focus returns to the tile, or to its neighbour when two tiles became one.
- [x] 6.3 Make Set count act on the tile's version. Verify: the two new scenarios of "Set count", and a selection of an Any, an Original and an RS tile.
- [x] 6.4 Add the version choice to `AddToListDialog`, and the changed count to `addedToast`. Verify: `add-to-list-source.test.ts` and `add-to-list-text.test.ts` cover it; on a local copy, each scenario of "Choosing a version while adding" and "Adding beside a version already there".

## 7. Close

- [x] 7.1 Walk the whole flow on a local copy with two accounts: rin.trades lists an original and a reprint, mia wants one, then both. Check For you, Browse, a person page, the offer page, a send up to the request, the alert, and a received objekt. Verify: every surface agrees, and none names the other version.
- [x] 7.2 Before release C, check on the server that releases A and B run. Verify: the versions of the web and the worker images are written here.
  - Read on the server 2026-12-29, about 15:05 UTC. Web: both containers run the image of `ad68256f9` (release A), started 11:11 UTC. Worker: built from `e104d8275`, which holds release B (`3cdaf7fe6`, `bc6f43035`), started 12:43 UTC; its bundle contains `decidedUntil`. The worker's image label can't be used: it shows the base image's revision.
- [x] 7.3 Update `packages/api/AGENTS.md` (match keys, exact beats Any on a list), `apps/worker/AGENTS.md` (`decidedUntil`, the version rows of `want_alert_sent`), `packages/api/docs/{lists,trade,offers,notifications}.md`, and say whether `apps/web/AGENTS.md` changed (it did not: its `set-*` row already covers the new dialog). Verify: `bun run check` and `openspec validate want-a-version --strict` pass.

## Workflow follow-up

- A native reader checks the ko and ja strings.
- A day after release B, read-only: the job's time per run and Sentry. A day after release C: how many wants name a version, how many alerts waited for a mark and how long, and that none was sent twice.
- Before archiving, compare "No mark without a copy" with the main spec, and turn the exceptions to the requirements of `original-and-reprint-price` into changes of their text where that reads better.
