# Design

## Context

See proposal.md for why. What shapes the approach:

- Serials live in the indexer database (`objekt.serial`, 26.8M rows), Cosmo's reads in the main one (`cosmo_objekt`). They are on two servers, so no query can join them.
- `serial_eligible` already marks the reads that may be compared: minted after the cutoff, same collection, not moved since the read. There are 30,062 of them.
- Every logged `error` goes to Sentry through the worker's logger; a `warn` stays in the container's log, which a redeploy wipes.
- Read-only on production, 2026-12-24 20:15 MYT:

| Read | Time | Found |
| --- | --- | --- |
| Objekts at #0 minted after the cutoff, over an hour old | 0.4 s | 0 |
| Eligible reads against shown serials | under 1 minute with `psql`, both databases | 0 of 30,062 disagree |
| Repeats in all collections, with their holders | 25.7 s | 476: 474 all before the cutoff, 2 known |
| The finished job, all of the above | 44 s | nothing wrong |

## Goals / Non-Goals

**Goals:** a clean result today, so the first report means something new; every rule tested without a database.

**Non-Goals:** finding a wrong serial that nothing contradicts.

## Decisions

**A job, not a script.** The #0 bug lasted three months because nobody looked. A script needs someone to run it. The job function takes no arguments and imports neither Redis nor the Sentry setup, so it can also be run by hand on a read-only connection.

**`error`, not `warn`.** The worker's logging rule keeps `error` for what only a person can fix, and these findings qualify: the serial jobs have already had their chance. It is one event a day at most, plus one per deploy, while something stays wrong.

**A line when nothing is wrong.** The logging rule keeps a run that changed nothing silent. This job never changes anything, so silence would read the same as a job that stopped running. `AGENTS.md` names the exception.

**A pure module and a thin job.** `lib/serial-check.ts` takes plain rows and returns the findings and the report text. `job/check-serials.ts` does the reads:

1. Objekts at 0, through the index on `serial`, joined to their collection's slug.
2. The shown serials of the eligible reads, by id, with one array parameter. The reads come from `cosmo_objekt` before the indexer transaction starts, so a read applied in between agrees.
3. Repeats: a `GROUP BY collection_id, serial HAVING count(*) > 1` over `idx_objekt_collection_serial`. Its few hundred rows go back as arrays to fetch the holders. Filtering on mint time inside the group would need the heap or a sort of the whole table.
4. Manual anchors of the collections that have any.

Every rule, the time limits included, is in the pure module.

**Read-only by transaction.** The indexer reads run in one `READ ONLY`, `REPEATABLE READ` transaction with a local `statement_timeout` of 5 minutes, so they see one state of the serials and a bad plan cannot hold a connection all day.

**Online or physical** follows the serial jobs: a collection in `preAssignedCollections` counts as physical. That decides which word of `COSMO_OBJEKT_WRITES` must be on before its reads are compared.

**When.** 20:22 UTC, 04:22 in Malaysia: after the 20:20 serial runs and before `fix-collection` at 20:23, which inserts held-back objekts at #0 with their old mint time. It is clear of Sunday's boundary check at 19:08 and 19:38. At start-up it is the last entry of `startupRuns`. It runs only where `indexerWrites` is on.

**An untried read waits one hour, not a day.** No column says when a read was first recorded, and every sync renews `observed_at`, about every 3 hours. A wait longer than that would never end for a connected account.

**A calculated repeat is reported even where the online spec allows it.** "Online serials may repeat" lets the count run into a confirmed serial when nothing closer is known. Most of the 23 repeats of 2026-12-24 had that shape and were wrong, so it is worth a look. When the dry run moves nothing, the repeat joins the known list. Production has none today.

**Known repeats** are a constant list of `{ slug, serial }`. A table or a setting would be more to look after than two rows are worth. When one is settled its row is deleted.

**Alternatives set aside**

- Checking inside the 5-minute serial jobs: they load only collections with new objekts, and they would judge their own arithmetic.
- Reading only collections that changed: faster, but a rule change can break a collection that has no new objekt, and 26 seconds a day is cheap.
- Counting gaps too: an online collection can miss numbers for good reasons, so it would report every day.

## Risks / Trade-offs

- [A serial job is writing while the check reads] → a rewrite of one collection is one transaction, and the daily time sits between runs. A false report is still possible and is gone at the next check.
- [An objekt held back for its metadata is indexed hours after its mint, so it has no serial for up to 5 minutes] → the daily time avoids it; a start-up run can still meet one, and it is gone at the next check.
- [Cosmo corrects a number it gave before] → the read can wait up to 6 hours before the worker tries it again, so it can be reported once.
- [A bug that breaks a million serials at once would load them all] → about 750 MB for a million of each kind; the bugs so far were in the thousands.
- [The repeat read slows down as objekts are added] → the timeout turns it into a reported failure.
- [Sentry makes a new issue when the examples change] → wanted: a changed finding is news.

## Migration Plan

Deploy the worker; the first check runs about 3 minutes after the start. To roll back, deploy the previous image: nothing is stored.
