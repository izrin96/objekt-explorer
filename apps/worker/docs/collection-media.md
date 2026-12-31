# Collection images and media

Part of `apps/worker/AGENTS.md`, which points here.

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
