# Design

## Context

See proposal.md for why. Facts the approach rests on, read on 2026-12-11:

- **`Polygon_dump.sql`** (2.3 GB, plain SQL, CRLF lines): the Polygon indexer at block 72,410,234. `objekt` has 7,190,659 rows (`id, serial, transferrable, owner, minted, received, collection_id`; times in epoch milliseconds, addresses mixed case, `collection_id` a slug such as `atom01-seoyeon-104z`). 807,050 are held by the spin address, all with a serial; 62,066 of them are marked transferable. `transfer` has 10,973,453 rows and no transaction hash.
- **`backup_test.sql`** (the indexer just before the 2025 merge): `transfer_old` holds every Polygon transfer with its hash, `token_id` and production's collection uuid; `objekt_owner_mapping` holds, per re-minted token, the Polygon owner and its Abstract owner. The 2025 merge and `repair-polygon-merge` both read these.
- **Production**: 19 of the 807,050 exist, each as a 2026-12 mint from the null address with the dump's serial (19 of 19) and one or two transfer rows. The other 807,031 have no row. The spin address holds 7,769,377 objekts. `transfer` needs `id uuid`, `hash`, `token_id`, `collection_id`; `objekt` needs `serial NOT NULL`.
- **Collections**: 5,066 of the pool's 5,074 slugs exist in production. The other eight are `cream01-möbius-club-317z` to `-324z` (21,559 objekts), which production holds as `cream01-mobius-club-…`.
- **Serials**: the serial jobs number only objekts minted after 2026-06-04 and take an online collection's next serial from its highest earlier serial. Restored serials exceed production's highest earlier serial in 231 online and 45 offline collections; of those, 1 online and 43 offline collections hold any objekt minted after April 2025 (a looser bound than the real cutoff).
- **A win after the restore** needs no code: a known objekt held by the spin address becomes a transfer from the spin address (`decideRemint`), keeps its serial, and takes the chain's transferability.

## Goals / Non-Goals

**Goals:**
- The record of a spin-pool objekt reads like any Polygon-era objekt's: same address rule, same transfer shape, ids that sort by time.
- Every write is checkable before it happens and repeatable after a stop.

**Non-Goals:**
- Loading either dump into production, or a scratch database on the server.
- Matching the Polygon dump's `transfer` ids; production never held them.

## Decisions

### 1. Objekt rows from the Polygon dump, transfer rows from `transfer_old`

`transfer_old` has what production's `transfer` needs and the Polygon dump lacks: the hash. The Polygon dump has what `transfer_old` lacks: serial, and the objekt's mint and received times. The extraction checks them against each other: for every pool token, the number of transfers, the first and last timestamp and the last receiver (the spin address) must agree between the two files. A token that disagrees is left out and listed.

Alternative: transfers from the Polygon dump with an empty hash. Rejected: every Polygon-era row in production has a hash, and the web links it.

### 2. Extraction is local, the script reads flat files

`apps/worker/src/script/extract-polygon-spin.ts` reads both dumps as text, one `COPY` block at a time, and writes four files under `apps/worker/tmp/polygon/`: objekts (`token id, serial, minted, received, slug`), transfers (`token id, timestamp, hash, from, to`, Polygon addresses lowercased), the 2025 map (`polygon address, abstract address`, the majority Abstract wallet per Polygon wallet, the rule `repair-polygon-merge` uses) and the tokens the dumps disagree on. It touches no database and takes under two minutes.

Alternative, the first draft: restore both dumps into scratch databases on a local Postgres, as `repair-polygon-merge` documents. Dropped while implementing: no local server was running, the two dumps are about 6 GB of SQL, and reading the `COPY` blocks directly gives the same rows.

As run on 2026-12-11: 807,050 objekts, 1,998,301 transfers, 230,398 wallets (the count `base-chain-migration` recorded for the 2025 map), and 23 tokens where the Polygon dump holds one transfer more than `transfer_old`.

### 3. Addresses: 2025 map, then `address_map`, read at apply time

For each side that is not the null or the spin address: Polygon wallet → Abstract wallet by the 2025 map → Base wallet by production's `address_map` when that entry exists. No entry at either step leaves the address where it got to, lowercased. This is the rule `base-chain-migration` settled on (an unmapped address is left as it is, never blanked). An entry not yet applied (`applied_at` null) is used all the same: the `address-map` job will not revisit rows this script writes after it ran.

### 4. Transfer ids are UUIDv7 at the transfer's own time, derived from the row

`id` = a UUIDv7 whose timestamp is the transfer's and whose remaining bits come from a hash of `(token id, timestamp, hash, from, to)` in the source file. Ids then sort by time, as `repair-polygon-merge`'s do, and a second run produces the same ids, so `ON CONFLICT DO NOTHING` makes the insert repeatable.

Measured on 2026-12-11 (task 1.2, a sample of 4,369 Polygon-era production rows): every id is a UUIDv7 whose time is 2026-01-25, the day the table was rewritten, and id order follows transfer time within that day (correlation 0.97). So a restored id, timed 2022 to 2025, sorts below every id production holds. Inside one objekt's history that is right, since a restored token has no other rows before its Polygon ones. In a list ordered by id across objekts, such as one person's transfers, restored rows come after all of that person's other rows, including older ones. Accepted: placing restored ids inside the 2026-01-25 window would need the neighbours' ids for every row.

### 5. Objekt rows

`id` the token id, `owner` the spin address, `minted_at` and `received_at` from the dump, `serial` from the dump, `transferable` false, `collection_id` by slug with the eight `möbius` slugs mapped to `mobius`. Each transfer row takes the same `collection_id` and `token_id`.

### 6. Objekts already won

Found at apply time as pool tokens with an objekt row. For each: insert the Polygon transfers; set `minted_at` to the dump's; leave `owner`, `serial`, `received_at`, `transferable`, `collection_id`; set `from` of its earliest Base transfer, the mint from the null address, to the spin address. If the stored serial differs from the dump's, the token is listed and its serial left alone: Cosmo's metadata is the newer source.

### 7. Writes

Dry run by default with plain reads, refusing to start unless the connection is read-only; `--apply` writes. Tokens are processed in pages of a few thousand, each page one SERIALIZABLE transaction (objekts, then their transfers), retried on 40001 as `fix-transferability` does, so a win the indexer records mid-page fails one side and the page is planned again. `--after <token id>` resumes. `OUT=<file>` records each token's outcome (`inserted`, `joined`, `skipped` with the reason). No outbox row and no relay event is written.

The indexer and the worker keep running. Secondary indexes stay: 2.8M rows over 13 indexes is minutes, where the cutover's drop-and-recreate took an hour and stopped the site.

### 8. Serials of later mints

The dry run lists every collection where a restored serial is higher than production's highest pre-cutoff serial and the collection holds post-cutoff objekts. For those the owner runs the existing serial previews before the apply. The restored serials are the true ones, so a later serial that moves is moving to the right number; the step exists so the move is seen, not found.

## Risks / Trade-offs

- [A later mint's serial shifts in a few collections] → Decision 8; the dry run of 2026-12-11 lists 40 collections (39 offline, 1 online), most with a restored serial 1 to 5 above the current highest.
- [The two dumps disagree for a token] → Decision 1 leaves it out and lists it.
- [Autovacuum and WAL from 2.8M inserts on a two-core server] → pages with a pause between them; the dry run prints the row counts first; apply at a quiet hour.
- [Pages and feeds that order by transfer id or count objekts show more] → intended; task 4.3 reads the spin pool, a collection's supply and one sender's history before and after.
- [A person's activity gains 2022 to 2025 rows] → they are that person's own sends; Decision 3 puts them under the address the profile uses.
- [Rollback] → the `OUT` file names every inserted token; inserted rows are removable by token id, and the 19 joined objekts' three changed fields are recorded in it.

## Open Questions

None. The id layout question is answered in Decision 4.
