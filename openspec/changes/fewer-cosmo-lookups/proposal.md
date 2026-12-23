# Proposal

## Why

To number an objekt, the worker sometimes asks Cosmo's metadata API which collection a token belongs to, one call per token. The owner does not want to burst that API, and today it can.

- **Discovery starts over.** When a token mints outside its collection's stored ranges, the offline serial job asks again about every unminted token between that collection's mints, or between those of its last range. One new mint can cost over 50,000 calls.
- **It asks what the database knows.** A minted token's collection is in the indexer, but neither serial job looks there first. The online serial job makes at least 20 calls for every new online collection.
- **Nothing limits it across jobs.** Each collection sends 20 calls at a time, both serial jobs run 5 collections at a time, and they start in the same minute: up to 200 calls in flight.

A replay of block-season A drops over the 30 days to 2026-12-23, from the database alone, gives:

| | Calls | Busiest run |
|---|---|---|
| Today | 344,771 | 52,732 |
| Database first | 337,567 | 52,732 |
| Database first, answers remembered, starting empty | 275,816 | 51,610 |
| The same, once each collection's answers are filled in | 14,566 | 1,399 |

All 272 discoveries gave the same ranges each way. These are replayed counts, not logged ones: nothing counts the calls today. For the 703 online collections of those 30 days, at least 14,060 calls become 0.

## What Changes

- Both serial jobs take a minted token's collection from the indexer and ask Cosmo only about tokens the indexer has not seen.
- Discovery remembers Cosmo's answers for each offline collection and does not ask again. "Not found" is not remembered.
- At most 20 metadata calls are in flight across the serial jobs of the worker.
- One collection's discovery stops after 3,000 calls in a run, keeps its answers, and goes on in the next run. This spreads the first, unremembered discovery of a large collection.
- The hourly log line counts the calls made, so the saving can be checked.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: what discovery asks Cosmo, what it remembers, and its limits.
- `worker-online-serials`: the first check of a new collection uses the indexer first.

## Impact

- Routes: none. The change is in `apps/worker` and one table in `packages/db`.
- Code: `job/serial-discovery.ts`, its callers in `job/populate-serial.ts` and `job/verify-batch-boundaries.ts`, new pure modules in `lib/`, and `docs/offline-serials.md`.
- Data: one new table in the main database, about 3,000 small rows at most. Its migration needs the owner's approval. No serial or range should change.
- A new mint in a large collection not yet remembered can wait for its serial: about 90 minutes for a 52,000-call discovery, once per collection.

## Non-goals

- Dropping Cosmo from discovery. Only Cosmo knows which collection an unminted token is reserved for.
- Trusting the stored ranges instead of asking. In the replay that changed serials (see design.md).
- Filling every collection's answers in advance, which would itself be a burst.
- Other callers of the metadata API: the indexer, the held-transfer replay, and the manual edge probes (`PROBES`).
