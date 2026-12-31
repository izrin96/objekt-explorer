# worker

Scripts in `src/script/` run against the production `.env`; each header names its write gate and read-only guard, so read the header before running one. Pure logic goes in `src/lib/` with a `*.test.ts` beside it (`serial-math.ts` is the model).

An `@repo/api` import whose chain reaches `env.ts` (for example through `services/redis`) kills the worker on start. Read such tables directly with `db`, as `update-currency-rates` does.

A long-lived subscription that must run on one worker only goes through `whileLeader` (`src/lib/redis-lock.ts`), as the activity relay does.

## Logging

A run that changed something logs one `info` summary; a run that changed nothing stays silent, except in Want alerts and the Serial check (below). Per-item lines are `debug`. A frequent job adds its counts to a `heartbeat`. Drift and self-retrying failures are one `warn` per run with a count. A failed job, or a failure only a person can fix (an expired Cosmo refresh token), is `error`, which also goes to Sentry through the scrubber in `@repo/lib/error-scrub`.

## Held transfers

`fix-collection` replays the indexer's `pending_transfer` rows once Cosmo returns the metadata. It replays a token only when every held row is at or below `squid_processor.status`, and applies only final `transferability_update` rows: a write from a hot block would survive a reorg. A held row pins the verifier's `seenUntil` (`trade-verifier/indexer-head.ts`), so until the replay runs every trade and the staff console read the indexer as behind; hence every 5 minutes.

## Offline serials

Read `docs/offline-serials.md` before changing `job/serial-*.ts`, `job/populate-serial.ts`, `job/verify-batch-boundaries.ts`, `lib/drop-grid.ts`, `lib/drift-candidates.ts`, `lib/serial-*.ts`, or the serial scripts.

## Serial check

`job/check-serials.ts` reads the shown serials once a day and after each start, and never writes. It logs an `error` for what it finds, since the serial jobs have already had their chance and a `warn` is lost with the container; a clean run logs one line, so that silence means it stopped running. What each finding points to:

- **Still at #0**: the collection's job skips it or takes it for numbered. Read what that job logs at `WORKER_LOG_LEVEL=debug`; most of its lines name the collection by id, not slug. `pre-assigned, skipping` means a new collection that belongs in `preAssignedCollections` (`lib/serial-constants.ts`).
- **A Cosmo read disagrees**: the job refused the read or it conflicts with another one, which its `confirmed serials` lines say at `debug`. Compare it with the other known serials of the collection before adding an anchor.
- **A calculated repeat**: dry-run `script/renumber-serials.ts` on the collection. If nothing moves, the count ran into a known serial and only a closer one can settle it.

`KNOWN_REPEATS` (`lib/serial-check.ts`) leaves out repeats nobody can settle yet. Delete a row once the real number is known.

## Collection images

`job/process-collection-images.ts` is the only writer of the `processed_*` columns. Every stored thumbnail has three small files, 160, 320 and 420 px wide, named after it by `@repo/lib/thumbnail-sizes`. No row names them, and the web asks for them without checking, so a missing one is a broken picture: the job uploads every file before the row changes.

- To check that none is missing, run `script/backfill-thumbnail-sizes.ts` without `APPLY`: it must print 0. With `APPLY=1` it makes the missing ones.
- Roll the worker back only after the web: an older worker writes thumbnails without small files, and an older sweeper deletes them all.

## Collection media

`job/collection-media/` syncs connected Cosmo accounts' collections into `collection_media`, then applies that record to the indexer. It is the only writer of `cosmo_session` data and of `collection`'s media columns (`apps/indexer/AGENTS.md`, Staff colours).

- **Keep-alive.** Cosmo ends a web session after 45 to 60 minutes idle. With `COSMO_SESSION_KEEPALIVE=on`, a session gets one `users/me` at 20 to 25 minutes idle, inside the run's 4-minute budget; limits are `KEEPALIVE_*` in `lib/media-sync.ts`. The summary's `keep-alive ended: kept <hours> h` line measures Cosmo's absolute session lifetime.
- **Sync.** Every session leaves from one IP, so the budget is global (`lib/media-sync.ts`). A 429, 5xx, timeout or firewall 403 before any answer this run is Cosmo-wide: the phase stops and backs off (`collection-media:backoff` in Redis, so a restart keeps it). After an answer, the same failure parks only that session for 30 minutes. A 401 or 403 with Cosmo's JSON error is a dead session; any other 403 is `unavailable`, so one blocked egress kills no session. A cookie that fails to open is `key_unreadable` and skipped for 30 minutes, never marked dead, since a wrong `COSMO_SESSION_KEY` would otherwise erase every user's cookie.
- **Apply.** An expiry notice's payload carries `expiresAt` only, never a nickname or address.
- **Merge** (`mergeRecord`) is order-independent across sessions, so alternating sessions never flip a value.
- `band_image_url` is recorded and never written or copied, since `getBandImageUrl` reads the column before its hardcoded map. After an indexer rebuild the next run writes the record back, copies included; no replay script is needed.
- **Resolve** drops an unpinned staff colour equal to Cosmo's (`planCosmoResolve`) and commits its `mod_audit` entry (`detail.by = "cosmo"`) before the indexer write, the order `setCollectionColors` uses.

## Collection media copy

`job/copy-collection-media.ts` copies each record's `frontMedia` into our bucket, so the site never serves Cosmo's URL. It writes only the bucket and the record; the apply stays the one indexer writer.

- Keys are deterministic per slug and source (`copyKey`), so a retry overwrites its own object.
- Downloads send no cookie, header or proxy, refuse every redirect, and take the type from the bytes, never the response header.
- Logs carry hosts and counts, never a URL.
- **No inline delete.** A key may be shared, and the indexer row points at the old object until the apply runs. `script/cleanup-orphaned-collection-images.ts` sweeps orphans, keeping every key an indexer row or a record names.

## Cosmo objekt data

`recordPage` writes each page's `objekts[]` to `cosmo_objekt`. The run reads the indexer's final height before its first page request; without a height it records no objekts. Rows name no user, session or address. Grid use and `non_transferable_reason` count as current only while the indexer's `received_at` equals the row's. Names follow Cosmo's terms (transferable, non-transferable reason); "lock" belongs to `locked_objekts` and the job and database locks.

`COSMO_OBJEKT_WRITES`: see root `AGENTS.md` (Environment). Run `script/cosmo-objekt-plan.ts` (read-only) on production before enabling a word.

**Confirmed serials.** Recording sets `serial_due` only on a read that may move a serial, so the due pool stays small. Offline and pre-assigned: `docs/offline-serials.md`. Online:

- `populateSerial` is the one writer of online serials. `processCollection` always numbers with the anchors, or the next new mint would undo them. `script/renumber-serials.ts` runs this job's and the offline job's own steps on named collections, for objekts neither job picks (none at serial 0, no due read); its header has the flags.
- `planOnlineSerials` numbers a collection. Cosmo can number objekts minted in one second in another order than their token ids, so a known serial off the count moves it only when a swap inside its second does not explain it (openspec `online-swapped-serials`, design.md). After a change there, compare the dry run on production rows with a script that shares no code with it.
- Manual online anchors (`collection.serial_anchors`, added with `script/serial-anchor.ts` from a collector's report) apply whatever `COSMO_OBJEKT_WRITES` says and outrank a read on their token.

**Transferable guards** (`judgeTransferable`). Transferability follows the chain except for gridded objekts: Cosmo's reasons label whole collections (`welcome-objekt` on every 100Z) and its app sends welcome objekts the chain leaves open, while a gridded one reads `false` in Cosmo even where an early-2025 update left it `true` on chain. So `untransferable` writes only for a read Cosmo marks `used_for_grid`. `transferable` contradicts the chain, so it stays out of `COSMO_OBJEKT_WRITES`. Re-arm `report_*` rows by hand in slices of at most 50; a larger slice trips the breaker.

## Reprints

`job/reprints.ts` writes `objekt_variant` in the indexer database; the web only reads it. The rule is pure, in `lib/reprint-rule.ts`: bought in a sale, spun from a reprint, or gridded with one (openspec `worker-reprints`; what Cosmo says about reprints is in `docs/objekts.md`).

- Only `variant = 'reprint'` means a reprint. No row means not known to be one, never "original", except for a copy minted before `decidedUntil` (Want alerts, below); an `original` row exists only where Cosmo overruled us.
- A row with source `cosmo` is never replaced by the rule. Cosmo's word comes only from accounts with `cosmo_session.variant_consented`.
- A new sale is another entry in `REPRINT_SALES`, with its artist, class, seasons and times. Before writing one, look for the same sale for the other artists: the first release missed ARTMS. A sale of another season or artist also goes in `packages/lib/src/reprint.ts`, which `canBeReprint` reads to offer an RS price.
- `transferability_update.applied_at` is when the indexer wrote the row, not the block's time, and Base has no fixed block interval. A grid lock's time is asked from the chain by RPC, so `INDEXER_RPC_ENDPOINT` must be a Base one. "Lock" in this job means a grid's lock, neither `locked_objekts` nor a job lock.
- Several grids can be locked in one transaction. The calls name each grid's copies one after another, and only `transferability_update.id` keeps that order, so `locksFor` sorts by it. Which of those Specials came from which grid is not known: they get a mark only when every grid gives the same answer.
- A First or Double that neither a spin nor its own sale explains (`unexplained`, about 6 a day during the sale) is settled by its receipt: with COMO it was bought, without it was spun. A receipt that can't be read fails the run and the cursor stays, as with a lock's time. After `lateUntil` a paid one is no longer a reprint.
- A Double is never offered to `pairSpins`, nor is what arrived with one: without the Double, the rest of a purchase would pass for a spin's result.
- The cursor (`worker:reprints:cursor:<artists sold>` in Redis) may be lost: the job starts again from the sale's opening and writes the same rows. Adding an artist to `REPRINT_SALES` starts a new one by itself; after adding a season, a class or an earlier time for an artist already there, delete the key.

After a change to the rule, run `script/reprint-report.ts` (read-only) on production: it walks the rule without Cosmo's answers and lists where Cosmo disagrees.

## Transferability correction

`script/fix-transferability.ts` fixes `objekt.transferable` against `isObjektTransferable` on chain; its header holds flags and guards. Cosmo-spin's objekts are `false` in the database and `true` on chain by design, so it skips them. Only a gridded objekt's `cosmo_transferable` record keeps Cosmo's value, until a newer `transferability_update` supersedes it (`cosmoHold`); every other objekt follows the chain, as in the indexer. Two mismatches stay as they are (`settleMismatches`): a token Base has not minted, since the contract answers `false` for it, and a closed row whose latest Base change closed it. A full pass reads about 23M objekts in about 100 minutes at `RATE=8` on the VPS, about 7M an hour through a public endpoint from outside; the table prints only at the end, so a run cut short reports nothing.

## Chain move (Abstract → Base)

History and the cutover as run: openspec `base-chain-migration` (design.md). The address scripts are dry runs on a read-only connection (`PGOPTIONS='-c default_transaction_read_only=on'`) and write only with `--apply`; input files go under `tmp/`. `script/check-address-map.ts` checks `address_map` against Abstract's `ownerOf`.

**Late entries.** Cosmo keeps re-minting accounts: the indexer adds `remint` entries and the web `refresh` entries, with `applied_at` null. Until one is applied, that person's objekts sit under the Base wallet while their profile and offers sit under the Abstract address. `job/address-map/` applies them live (openspec `address-map-auto-apply`):

- It holds the verifier's lock, so no offer or trade is judged against a half-applied entry.
- An entry is planned with plain reads first; only an accepted entry opens the app transaction that locks seven tables, so a refused or waiting entry never queues that lock ahead of the web.
- `BEGIN` sits inside the `try`, and the run destroys both clients after a failed entry, so no aborted transaction returns to the shared pools.
- **Refused** entries wait for the owner, counted in an hourly `warn`: a Base wallet two entries point at, an old address that is another entry's Base wallet, two profiles linked to different accounts, an entry whose Base address is itself a key, a malformed or spin/null entry. An entry with a live Cosmo session waits for a working `COSMO_SESSION_KEY`.
- An applied entry can leave a list (the new address has its slug) or a Cosmo session behind; the run counts them in one `warn`. Move them by hand.

By hand: `apply-address-map.ts --app --unapplied --apply`, with the worker stopped or the job off, since the script takes no lock.

Two Abstract addresses on one Base wallet means one entry is wrong, never a shared wallet: `build-address-map` paired an account with the wallet holding its smallest and largest token, so an account that sent those away first got the receiver. The wrong side is the one whose other objekts the indexer wrote as owner changes from the shared wallet to another wallet; Abstract's `ownerOf` names their owner. Point that entry at the real wallet, then run `--app --apply`.

**Polygon spin pool.** `script/restore-polygon-spin.ts` restores the objekts the spin address held when Cosmo left Polygon (openspec `restore-polygon-spin-pool`); `script/extract-polygon-spin.ts` writes its inputs from the owner's two dumps, which are the only copy of that history and are never loaded into a database. Restored transfer ids are timed at the transfer, so they sort below every other id in the table.

The verifier reads the chain head through the worker's own `INDEXER_RPC_ENDPOINT`, and the web reads its own. An old-chain endpoint raises no error: the old chain has a block at the new height, so `seenUntil` reads months old and every trade reads as behind.

## Trade post drift

`script/trade-post-drift.ts` checks the `trade_post` invariants; read-only, exits 1 on any.

## Price history

`job/snapshot-price-history.ts` writes only today's UTC rows and never touches a past day.

A null `original_listing_count` means only that the row was recorded before the Original and RS were kept apart, so the job fills both counts, 0 included. A copy with no mark is recorded as Original only when it was minted before the reprint job's decided point (`decidedUntil`, Want alerts); later ones count in neither version. Without that point the reprint cursor stands in, which can only leave more copies out. The run needs the indexer: when it can't be read the run writes and removes nothing, and the last record stands.

## Trade verifier

Deadlines, expiry, stall reminders and the away grace are due against `seenUntil`, never the clock, so an objekt sent before the deadline but read late still verifies the leg. Every automatic accept goes through `acceptPicked` (`locked-trade.ts`), so notes and progress match whichever path accepts. A pending copy with a null `accept_by` gets its deadline from the worker the first time it sees the copy.

The 72-hour reminder goes to whoever's turn it is to send (`remindedParties`, built on the trade page's `tradeStep` and `partnerGoesFirst`); while both owe, that is only the one suggested to send first. A banned party is never reminded, since they can't sign in to read it, nor a payee whose partner is banned, since the reminder would send them to agree on payment. A trade in which it is nobody's turn to send keeps `reminded_at` empty, so a later run reminds once it is somebody's.

Offer upkeep counts a transfer from an item's `sent_at` when it has one, else from its offer's start: a counter keeps an objekt sent under the offer before it (`packages/api/docs/offers.md`, Objekts sent before Accept). A web that writes such items needs this worker first.

A cancel by the upkeep marks the items that ended the offer (`gone`; `packages/api/docs/offers.md`, What ended a cancelled offer). An objekt that is no longer with its giver is marked only when `leftGiver` finds a transfer from one of their wallets to a wallet that was linked to neither party when it was made: the giver may have unlinked the profile that still holds it, or the receiver passed on one sent early, or unlinked the profile it was sent to. The links at that time come from `address_link_event`, so every new way to unlink a profile must write its row there.

`removeReceived` runs in the same transaction that records a leg (Received objekts in `packages/api/docs/offers.md`).

A party on an unapplied `address_map` entry is never judged (`runSkips`), so a refused entry cancels nothing while it waits.

A leg the receiver marked received (`offer.confirmLeg`) is closed with `verified_at` and no `tx_hash`, and reads as delivered.

## Want alerts

Progress lives in the `worker_progress` row `want-alerts`, saved in the alerts' transaction, in the database the worker alerts on, so a local worker never moves production's cursor. Unreadable progress stalls the job with an error and never starts over.

`planAlerts` (`lib/want-alert-plan.ts`) applies `alertStep` (`packages/api/docs/notifications.md`, List alerts) to each list's stored rows, and `recordRun` writes the result. The advisory lock makes the job the only writer, which is what keeps a list at one unread alert across days: the unique index covers one day's key. `recordRun` returns only the people whose alert turned or stayed unread, so a quiet match publishes nothing. The heartbeat's "list alerts made" plus "returned" is how often people were alerted; the table cannot say, since a join moves `created_at`.

`keepMarks` keeps marks by age and never cuts the anchor; a count cap would drop it in a crash loop.

A match left out only because the owner cannot trade the objekt yet, because Can swap does not pass, or because the copy has no version yet, waits in `want_alert_waiting`, one row per match (the other person's entry and the recipient's list). `since` never moves once written, so the 24 hours (`WAIT_MS`) run once whatever is tested meanwhile; only entries on a list newly on Trade start again (`renewed`). Those entries also count as new against the recipient's own, whichever read finds them (`newLists` in `pairs.ts`). A row whose pair is gone (a block, a list off Trade) stays, since the match may come back. A row with `for_alert` false waits only to bring a hidden post back; while its entry is still in the overlap it is read again, and turns true if the alert is on by then. When a run reads a match both as new and as due, the new read counts, since the row can still say false.

**A want of one version** (`packages/api/docs/lists.md`, Wants of one version) judges a copy by its mark, which the reprint job writes some minutes after the mint.

- `decidedUntil` in the progress row is the highest reprint cursor a run has seen (`decidedSpan`). Copies minted before it have their mark; a later one has no version yet and its match waits in `want_alert_waiting`. It never falls, so a lost or rewound cursor undoes no decision. A mark that a second pass adds to an older copy alerts nobody by itself: that copy's matches were already judged as Original. An artist added to `REPRINT_SALES` starts a cursor from the sale's opening while `decidedUntil` stays where it was, so until the reprint job catches up its reprints pass for originals here: deploy that worker before any web that lets people want a version of that artist. A run reads the cursor before any `objekt_variant` row, since the job writes the rows first: the other way round, a copy marked in between passes for an original.
- `fetchMarked` reads the copies minted between the last `decidedUntil` and this one, and `loadDue` reads their matches again, so an alert goes out in the first run after the mark.
- `want_alert_sent` holds the plain slug, as before, and `slug#<version>` for each version the alert told of (`sentKeys`). An Any want is stopped by the plain row, an exact one only by its own, so `pairsSql` skips its `NOT EXISTS` for a collection the list wants by version and `judge` reads the version rows. That test is one probe of `list_entries_version_idx` for each pair: as a set of every row with a version, Postgres reads it again for each pair once it is too big to hash (175,000 rows), 14 ms a pair. An alert for Any about a copy with no version yet writes `slug#<token id>`, so an Any want set to that version later is not told twice. A plain row alone, from before the first sale, counts as Original (`toldOf`).

A waiting match is read again when one of its two people changed (`changes.ts`): their `tradeVersionKey` moved, a trade block or ban reached its end date, or an alert was turned on. A rule refresh and an objekt that arrives touch fewer (next paragraph). **Any new write that can change who matches must bump `tradeVersionKey`** (`packages/api/docs/trade.md`, Caches and Redis), or only the pass below finds it. The version is read before the data it guards, for a person who starts to wait too: a change commits and then bumps, so reading it later would hide the change. Every run that finishes logs its line with the time of each part, also one that changed nothing, since a quiet run's length shows whether the job keeps up; the heartbeat's slowest parts of the hour need not be the same run's. Arrivals are read by `transfer.id`, a UUIDv7 made when the indexer parses the transfer, so a block indexed late is not missed.

**A rule refresh or an arriving objekt is not a full change.** An objekt on one of a person's have or sale lists that reaches them, or becomes transferable, can only help with someone who wants that collection, so only those matches are read again (`fetchTouched`). `refresh-list-rules` adds new collections to dozens of want lists at once, and testing every match of every owner made runs take minutes. It bumps `ruleVersionKey` too (`bumpRuleVersion`), the job looks for a trade version that moved by more or less than that one (`changedPeople`), and only the owner's matches with people who offer a collection their rules just added are read again. Use `bumpRuleVersion` only for a write that adds or removes a rule's entries on a want list and changes nothing else, since `fetchRuleWants` reads only entries with a `rule_id`. An edit by hand is not one: it moves `lists.updated_at`, which can bring back an idle post, and then any of its collections can let a match pass. Bump right after the commit, since `fetchRuleWants` looks back only as far as the overlap (`ruleFloor` keeps that place while Redis cannot be read).

`dueGroups` reads every recipient's matches again within six hours. Only that pass finds a transfer held back for its metadata and replayed later (its id is old), an address-map move, and a change whose bump was lost with Redis.

A run makes at most `TEST_LIMIT` Can swap tests; the rest, and those that failed, are `owed` and go first in the next run.

`fetchDuePairs` and the `cand` step in `pairs.ts` have planner traps: Postgres expects one row where thousands come and picks a nested loop, and the same read takes 10 seconds instead of 0.3. Each step is materialized for that reason, and `IS TRUE` keeps the listed-post test hashed. The busiest partner's lists hold several hundred thousand entries, so slugs are compared in byte order (`COLLATE "C"`) and trade blocks are checked once per list, not per pair. After a change there, time it with one person, twelve people, the busiest recipient and the busiest partner; one shape alone hides the bad plan.

Partner and post rules come from `@repo/api` (`pairs.ts` uses `tradePartnerSql`, `hiddenRowAtSql`, `notTradeSanctioned`, `listedPostsCte`, `postsCte`, `offerMatchesWantSql`, `saleMatchesWantSql`, `boundOfferListSql` and `ownMatchListSql`, the two match fragments from `lib/trade-sql.ts`; `context.ts` uses `sideStateSql`, `matchableListSql` and `ownMatchListSql`); change them there. The recipient side reads only lists `ownMatchListSql` passes, so a post's own list off Trade alerts no one, and `swapPair` judges the link the same way; an empty side of a post is no side, so `swapPair` also needs the paired list to hold an entry or, on a want list, a rule. A For sale match alerts at once; a swap match asks `mutualPartnerIds` only for a recipient list with `swapPair`, so the alert and the page agree, and otherwise alerts with no reason. `notification_pref.match` is not read.

## Want-list rules

`job/refresh-list-rules.ts` leaves `lists.updated_at` alone: the feed reads it as the owner's edit, so a refresh would keep an idle post listed and show it as updated. Want alerts rely on that too (`bumpRuleVersion`, above).

A rule can want Original or RS (`packages/api/docs/lists.md`, Want-list rules). Deploy the worker that knows versions before the web that offers them, and take it back only once no rule has a version: an older one adds the collections an RS rule leaves out, as Any, and alerts for originals. What an older web writes, the next refresh corrects. It moves an RS rule to a season without reprints and leaves its version, so the refresh makes such a rule Any.

The run reads the reprinted slugs itself, never from Redis, or it would not learn of a new reprint. When that read fails or finds nothing, it leaves RS rules as they are.
