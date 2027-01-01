# Design

Only what needs a reason. The rest of the rule is in the archived design of `reprint-mark`.

## Which grid a Special came from

**Splitting.** The lock call names each grid's copies one after another, also when it holds other people's grids, and `transferability_update.id` (UUIDv7) keeps that order. So one owner's copies of one edition, read in that order, fall into parts of 8 or 4 with every number once. When a part does not, a copy is missing and the grouping is unknown.

**Which Special.** Neither the lock call nor the mint call names the other, and the order of the Specials does not have to be the order of the grids. So a Special matched to such a transaction gets an answer only when every grid it may have come from gives the same one: all hold a reprint, or none does. Where the grouping is unknown, that means all copies or none. A grid with a copy minted after the Special is left out, which also keeps a second pass from answering otherwise than the first.

**Pairing.** Taking the first lock within a window fails twice: a gap over the window shifts every later grid by one, and a wider window lets a Special from a spin, or one whose neighbour was not read, take another grid's lock. Instead both sides stay in time order and the smallest sum of gaps wins, where a Special without a lock costs one whole window. So a lock goes to the Special beside it, and a shift happens only when it fits better as a whole. A lock none of whose grids existed when a Special was minted is never paired with it.

**Two minutes.** In the two people's grids that failed (38 grids), a lock came up to 72 seconds before its Special and 18 after. Two minutes leaves room over 72 seconds. A lock at exactly two minutes is not taken.

The job also reads Specials for four minutes after its span: the last Special of the span can have a lock two minutes later, and that lock's own Special can come two minutes after it. It stops four minutes before the indexer's final block.

## Doubles

Leaving only the Double out of the pairing would break purchases: of a First and a Double bought together, the First would be alone, and one waiting spin would explain it. So everything that reached the owner in the Double's transaction is left out.

## The receipt

- It is read only for a First or Double with no spin in 10 minutes and outside its own sale: 18 in 80 hours.
- For one without COMO, the job reads that owner's spins, mints and locks 60 minutes further back, and the receipts of their other unexplained mints there, so that a spin another late result has taken is not used twice.
- Without the receipt the run fails before it writes, the cursor stays, and the next run asks again, as with a lock's time.
- COMO amounts of 0 occur, and count as none.
- Known limit: a Premier or Welcome that came late from a spin is not asked about, so its spin looks unused, and a First spun late after it can take that spin's mark. Not seen in the 80 hours.

## Second pass

The same facts give the same rows, so a rewound or lost cursor stays safe. `decidedUntil` never falls. A mark added to an older copy therefore starts no want alert by itself, and an alert already sent for it as an Original stays.
