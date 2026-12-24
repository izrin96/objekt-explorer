# Proposal

> **Parked by the owner on 2026-12-24.** Nothing is built. Today's rule already gives 27,625 of 27,761 hidden serials right and the new one 28 more, for 1,831 shown serials moved. Reopen it when collectors report wrong online serials, or when the online job's warning grows well past 59 confirmed serials. Rerun task 2.1's measurement first: the figures below are from 2026-12-24.

## Why

The worker numbers online objekts in token id order. Cosmo can number objekts minted in the same second in another order, so a confirmed serial can sit a little above or below the worker's count while the count itself is right. Today's rule handles both cases wrongly:

- **A confirmed serial lower than one before it** makes the worker leave out every confirmed serial of the collection. Six collections are in that state (59 reads, the warning in the worker's log). 14 of their objekts show a number Cosmo contradicts, and new reads there change nothing.
- **A confirmed serial off the count, with nothing running backwards,** makes the worker count on from it, although the next confirmed serial is back on the old count. In 17 collections this repeats 23 serials and leaves up to 256 objekts per collection off by 1 to 4.

A read-only check on 2026-12-24 covered all 4,401 online collections that hold a confirmed serial or manual anchor on a post-cutoff objekt (27,761 of them). In the 23 collections above, each repeated serial has a missing one to match it, or the reads show a few serials of one second exchanged. Both are what a swap inside one second leaves behind.

## What Changes

- An objekt with a confirmed serial always holds it, unless its collection's confirmed serials clash in a way a swap does not explain.
- A confirmed serial or manual anchor explained by a swap inside its second no longer moves the count for the objekts after it.
- The other objekts of that second take the numbers left over, in token id order.
- A last known serial that is off the count, with no later one to show whether the count returns, moves the count as it does today.
- Confirmed serials that run backwards across different seconds are left out and reported, as today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-online-serials`: when a known serial moves the count, and which clashes leave a collection's confirmed serials out.

## Impact

- Routes: none. The change is in `apps/worker` only; the site reads the rewritten serials as before.
- Code: `lib/online-anchors.ts`, `computeOnlineSerials` in `lib/serial-math.ts`, their callers `job/populate-serial.ts`, `script/serial-anchor.ts` and `script/cosmo-objekt-plan.ts`, and `apps/worker/AGENTS.md`.
- Data: with the rows of 2026-12-24, 1,831 shown serials of 23 collections move, by -4 to +5. Each collection moves at its next mint or read **once the worker is deployed**, so the owner approves the moves before the deploy.
- No migration, no new dependency, no Cosmo call.

## Non-goals

- Offline collections.
- Serials minted before the v1 cutoff. 40 collections repeat serials there; those are Cosmo's own numbers.
- A swap no confirmed serial shows. Two objekts of one second with no read keep token id order.
- `divine02-shion-100z`: its last read (#191, one above the count) may be a swap or a real step. 745 objekts follow it, so it stays as it is until a later read settles it.
- Accepting a manual anchor that runs backwards against another manual anchor of the same second.
