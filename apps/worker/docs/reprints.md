# Reprints

Part of `apps/worker/AGENTS.md`, which points here.

## Reprints

`job/reprints.ts` writes `objekt_variant` in the indexer database; the web only reads it. The rule is pure, in `lib/reprint-rule.ts`: bought in a sale, spun from a reprint, or gridded with one (openspec `worker-reprints`; what Cosmo says about reprints is in `docs/objekts.md`).

- Only `variant = 'reprint'` means a reprint. No row means not known to be one, never "original", except for a copy minted before `decidedUntil` (`docs/want-alerts.md`); an `original` row exists only where Cosmo overruled us.
- A row with source `cosmo` is never replaced by the rule. Cosmo's word comes only from accounts with `cosmo_session.variant_consented`.
- A new sale is another entry in `REPRINT_SALES`, with its artist, class, seasons and times. Before writing one, look for the same sale for the other artists: the first release missed ARTMS. A sale of another season or artist also goes in `packages/lib/src/reprint.ts`, which `canBeReprint` reads to offer an RS price.
- `transferability_update.applied_at` is when the indexer wrote the row, not the block's time, and Base has no fixed block interval. A grid lock's time is asked from the chain by RPC, so `INDEXER_RPC_ENDPOINT` must be a Base one. "Lock" in this job means a grid's lock, neither `locked_objekts` nor a job lock.
- Several grids can be locked in one transaction. The calls name each grid's copies one after another, and only `transferability_update.id` keeps that order, so `locksFor` sorts by it. Which of those Specials came from which grid is not known: they get a mark only when every grid gives the same answer.
- A First or Double that neither a spin nor its own sale explains (`unexplained`, about 6 a day during the sale) is settled by its receipt: with COMO it was bought, without it was spun. A receipt that can't be read fails the run and the cursor stays, as with a lock's time. After `lateUntil` a paid one is no longer a reprint.
- A Double is never offered to `pairSpins`, nor is what arrived with one: without the Double, the rest of a purchase would pass for a spin's result.
- The cursor (`worker:reprints:cursor:<artists sold>` in Redis) may be lost: the job starts again from the sale's opening and writes the same rows. Adding an artist to `REPRINT_SALES` starts a new one by itself; after adding a season, a class or an earlier time for an artist already there, delete the key.

After a change to the rule, run `script/reprint-report.ts` (read-only) on production: it walks the rule without Cosmo's answers and lists where Cosmo disagrees.

## Price history

`job/snapshot-price-history.ts` writes only today's UTC rows and never touches a past day.

A null `original_listing_count` means only that the row was recorded before the Original and RS were kept apart, so the job fills both counts, 0 included. A copy with no mark is recorded as Original only when it was minted before the reprint job's decided point (`decidedUntil`, `docs/want-alerts.md`); later ones count in neither version. Without that point the reprint cursor stands in, which can only leave more copies out. The run needs the indexer: when it can't be read the run writes and removes nothing, and the last record stands.
