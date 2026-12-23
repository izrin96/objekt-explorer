# Design

## Context

`discoverBatches` (`job/serial-discovery.ts`) walks a collection's minted tokens in order. In each gap it calls `findBoundaryTokenId`, which asks Cosmo about 20 tokens at a time until one belongs to another collection. `planRediscovery` restarts it from the last range when every uncovered token is past that range's start, and from the first token otherwise. Two scheduled jobs reach it: populate (every 5 minutes) and the drift passes, which share the `serial-offline` lock. `populateSerial`, the online job, has its own lock and calls `findBoundaryTokenId` alone, to see whether a new collection's first token was reserved in advance.

In the replay, 16 discoveries that started from the first token made two thirds of the calls. Almost all of these were about unminted tokens the same collection had already asked about.

## Goals / Non-Goals

**Goals:**

- The ranges discovery returns do not change.
- The cost of a new mint follows the tokens never asked about, not the size of the collection.

**Non-Goals:**

- No change to refinement, the grids, or when a rediscovery is triggered.

## Decisions

### Remember Cosmo's raw answers, not our ranges

The stored ranges look like a free memory, but refinement has rounded them to whole blocks of 100 and claimed gaps, so they hold tokens Cosmo gave to another collection. Reusing them in the replay changed the resulting ranges in 25 of 1,107 discoveries over 60 days. On `cream02-s13-x-s22-601a`, with v1 serials hidden, 2 of 50 came out right instead of 50. Raw answers changed none of the 1,107.

For each collection the memory holds the tokens Cosmo said are its own, as intervals joined across its minted tokens, and the tokens Cosmo said are another collection's. "Not found" passes the scan as today and is not stored, since the token may be assigned later.

### A table in the main database

`serial_token_answers`: `slug` (primary key), `own` (jsonb intervals), `other` (jsonb token ids), `updated_at`. Redis would need no migration, but losing it would bring back the calls this change removes. A column on the indexer's `collection` would mix worker state into a table the indexer owns. The row is written after each discovery, complete or not. The `serial-offline` lock already keeps two scheduled discoveries of one collection apart; a script run by hand can overlap one, so saving locks the row, merges into it and writes it back in one transaction, and neither loses the other's answers.

### The indexer comes first and wins

A pure module, `lib/token-answers.ts`, answers "own, other or unknown" for a token from the minted tokens, then from the memory. Each scan stops at the nearest token known to be another collection's, and asks Cosmo only about unknown tokens before it, nearest first, 20 at a time. An objekt with no collection yet counts as unknown.

If the indexer shows another collection's mint on a token remembered as own, Cosmo's answer has changed. The remembered interval around that token is dropped and asked again; the rest stays.

A collection can have thousands of gaps, so minted tokens are read by span, not per gap: neighbouring mints less than 1,000 apart form one span, read once with `tokenIdRange` as `loadDrop` does. Beyond a span, reads go outward 1,000 tokens at a time until another collection's mint is found or the scan's own limit is reached.

### One limit for the process

A small limiter in `lib/` allows 20 metadata calls in flight, shared by the online job, populate and the drift passes. `ofetch` retries stay inside a slot. The manual probe uses it too, since it is the same call. A script run by hand is its own process with its own 20.

### A budget per collection, not per run

Discovery throws a "paused" result once a collection has made 3,000 calls in a run. Its answers are saved first, so the next run goes on from there. A budget for the whole run would let one large collection hold up every new drop. The last scan of a paused discovery gives no range, so nothing is written for that collection until discovery completes. A drift pass treats a paused collection as failed, which it already tries again. Scripts run by hand have no budget.

In the replay 7 of 272 discoveries pass 3,000 calls while the memory is empty, and none once it is filled.

### Count the calls

Each serial heartbeat adds "Cosmo lookups", "not found", "answers reused" and "discoveries paused". Without the first there is no way to tell the replay from reality.

## Risks / Trade-offs

- [The replay had to guess about tokens no one has minted and no stored range holds; it took them as another collection's] → If Cosmo answers "not found" for many of them, calls today and after are both higher, and those are asked again each time. The "not found" count shows it; remembering them for a day would be the next step.
- [The first discovery of each large existing collection still costs its full price] → Spread by the budget, once per collection. The replay's first 30 days from empty save 20%.
- [A new mint in such a collection waits for its serial] → Up to about 90 minutes in the worst case seen, against about 5 today.
- [A wrong answer from Cosmo is now kept] → Any mint that contradicts it corrects it. Deleting the row makes the next discovery ask again.
- [The replay leaves out drift rediscoveries and collections outside block-season A drops] → The heartbeat covers them.

## Migration Plan

1. Deploy the call counts alone and read a few days of them, for a real baseline.
2. The owner approves and runs the migration, then deploys the rest.
3. Compare the counts, and compare ranges as task 4.2 describes.

Rollback: revert the worker. The table can stay; nothing else reads it.
