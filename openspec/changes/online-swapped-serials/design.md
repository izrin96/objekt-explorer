# Design

## Context

`onlineAnchors` turns confirmed serials and manual anchors into anchors, and drops all confirmed serials when any pair runs backwards. `computeOnlineSerials` walks the post-cutoff objekts in token id order and restarts its count at every anchor. Neither looks at the mint time, although every row carries it.

Terms used here:

- **Known serial**: a confirmed serial, or a manual anchor.
- **The count**: the serial an objekt would take by counting on from the last known serial that moved the count, or from the highest pre-cutoff serial.
- **A second**: the collection's post-cutoff objekts with the same `minted_at`.

## Goals / Non-Goals

**Goals:** every known serial is shown; a swap inside a second leaves the objekts after it alone; a real step in Cosmo's numbering still moves the count; no serial repeats because of the worker's own counting.

**Non-Goals:** see the proposal.

## Decisions

### A swap needs two proofs

A second whose known serials are off the count is a **swap** when both hold:

1. **It fits.** The second holds at least two objekts, its known serials all differ, and each lies among the serials the count gives that second.
2. **The count returns.** A later second holds a known serial on the count, looking past seconds that are themselves off it but fit it; or the second's own known serials run backwards in token id order, which only a swap does.

Otherwise the known serials move the count as today. When the second's known serials run backwards but do not fit the current count, the count first moves by the step at which they do fit, if there is one.

The first proof alone was not enough: of 36 known serials that fit their second and had a later one, the count returned after 28 and not after 8. The second alone would let a misread pass as a swap.

### Alternatives measured

Each known serial was hidden in turn and predicted from the others (27,761 of them, rows of 2026-12-24). The simulation of today's rule gives exactly the serials on production.

| Rule | Right | Known serials shown wrong | Repeats | Serials moved |
|---|---|---|---|---|
| Today | 27,625 | 14 | 23 | 0 |
| Fits its second, no second proof | 27,647 | 0 | 0 | 4,755 |
| Fits, and the next known serial is on the count | 27,650 | 0 | 1 | 1,801 |
| **Fits, and the count returns (chosen)** | **27,653** | **0** | **0** | **1,831** |

Leaving out only the swapped pair, the first idea, repaired the 14 and none of the 17 collections with repeats.

The chosen rule is worse than today's on 4 hidden serials (2 of `cream02-shion-118z`, 2 of `divine02-yubin-105z`). Each has another known serial beside it in the same swapped second, so hiding it removes the evidence for its own swap.

### The rest of a swapped second takes the numbers left over

The second's serials under the count, less its known ones, go to its other objekts in token id order. This is why a swap leaves no repeat. For two objekts it is exact. For more it is the smallest change that fits, and a later read corrects it.

### Clashes a swap does not explain keep today's behaviour

When confirmed serials still run backwards across seconds after swaps are taken out, all confirmed serials of the collection are left out and reported, and manual anchors still anchor. No collection is in that state today, so the warning goes quiet and means something again.

### Where the code goes

One pure function in `lib/online-anchors.ts` takes the sorted post-cutoff rows and the known serials, and returns the serial of every row together with the conflicts. `computeOnlineSerials` keeps the pre-cutoff base and the head skip. Rows are already loaded with `minted_at`, so nothing new is read.

## Risks / Trade-offs

- [A swap and a real step can look the same at a collection's last known serial] → Without the second proof the count moves as today, and the next read settles it.
- [Cosmo really does mint one serial twice in online collections] → Two equal known serials in a second are not a swap, so they keep today's behaviour. A repeat no read shows cannot be told from a swap; where the count returns, a swap needs one cause and a real repeat needs a skipped serial as well.
- [1,831 shown serials move, 513 of them in one collection] → The owner sees the list before the deploy, and an independent check compares it with the dry run.
- [A redeployed worker applies the moves by itself] → Approval comes before the deploy, not after.

## Migration Plan

1. Dry run every online collection that holds a known serial, and compare it with the independent script's list.
2. The owner approves the moves, then deploys the worker.
3. Apply the 23 collections with `renumber-serials.ts --apply`, so they do not wait for a mint.

Rollback: revert, deploy, and run `renumber-serials.ts --apply` on the 23 collections.

## Open Questions

None.
