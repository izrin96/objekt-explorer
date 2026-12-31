# Cosmo objekt data

Part of `apps/worker/AGENTS.md`, which points here.

## Cosmo objekt data

`recordPage` writes each page's `objekts[]` to `cosmo_objekt`. The run reads the indexer's final height before its first page request; without a height it records no objekts. Rows name no user, session or address. Grid use and `non_transferable_reason` count as current only while the indexer's `received_at` equals the row's. Names follow Cosmo's terms (transferable, non-transferable reason); "lock" belongs to `locked_objekts` and the job and database locks.

`COSMO_OBJEKT_WRITES`: see root `AGENTS.md` (Environment). Run `script/cosmo-objekt-plan.ts` (read-only) on production before enabling a word.

**Confirmed serials.** Recording sets `serial_due` only on a read that may move a serial, so the due pool stays small. Offline and pre-assigned: `docs/offline-serials.md`. Online:

- `populateSerial` is the one writer of online serials. `processCollection` always numbers with the anchors, or the next new mint would undo them. `script/renumber-serials.ts` runs this job's and the offline job's own steps on named collections, for objekts neither job picks (none at serial 0, no due read); its header has the flags.
- `planOnlineSerials` numbers a collection. Cosmo can number objekts minted in one second in another order than their token ids, so a known serial off the count moves it only when a swap inside its second does not explain it (openspec `online-swapped-serials`, design.md). After a change there, compare the dry run on production rows with a script that shares no code with it.
- Manual online anchors (`collection.serial_anchors`, added with `script/serial-anchor.ts` from a collector's report) apply whatever `COSMO_OBJEKT_WRITES` says and outrank a read on their token.

**Transferable guards** (`judgeTransferable`). Transferability follows the chain except for gridded objekts: Cosmo's reasons label whole collections (`welcome-objekt` on every 100Z) and its app sends welcome objekts the chain leaves open, while a gridded one reads `false` in Cosmo even where an early-2025 update left it `true` on chain. So `untransferable` writes only for a read Cosmo marks `used_for_grid`. `transferable` contradicts the chain, so it stays out of `COSMO_OBJEKT_WRITES`. Re-arm `report_*` rows by hand in slices of at most 50; a larger slice trips the breaker.

## Transferability correction

`script/fix-transferability.ts` fixes `objekt.transferable` against `isObjektTransferable` on chain; its header holds flags and guards. Cosmo-spin's objekts are `false` in the database and `true` on chain by design, so it skips them. Only a gridded objekt's `cosmo_transferable` record keeps Cosmo's value, until a newer `transferability_update` supersedes it (`cosmoHold`); every other objekt follows the chain, as in the indexer. Two mismatches stay as they are (`settleMismatches`): a token Base has not minted, since the contract answers `false` for it, and a closed row whose latest Base change closed it. A full pass reads about 23M objekts in about 100 minutes at `RATE=8` on the VPS, about 7M an hour through a public endpoint from outside; the table prints only at the end, so a run cut short reports nothing.
