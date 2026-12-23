# Design

## Context

`fitDrop` (`job/serial-grids.ts`) loads a drop and calls the pure `fitDropGrid` (`lib/drop-grid.ts`), which takes the number of minted members as the number of slots. Its result reaches production in two ways: `applyGrids` on every range write, and `settleDrop` in the populate job, which writes every member of an open drop but only once it is roster-complete. See proposal.md (Why) for the replay.

## Goals / Non-Goals

**Goals:**

- A drop that fits today keeps exactly the fit it has.
- A written partial fit is stable: the next run reads it back and finds the same grid.

**Non-Goals:**

- No new column. "Partial" is worked out on each run and never stored.

## Decisions

### A fallback, not a replacement

`fitDropOrPartial` tries `fitPartialGrid` only when no size at all passes `fitDropGrid`, the drop is start-pinned, and it has fewer minted members than the roster. Several sizes passing is already an answer: no fit. In the replay, trying the partial fit first gave the same counts, and the fallback cannot change a drop that fits now.

### The member count is a range, the slot size must be unique

`fitPartialGrid(region, roster)` tries each slot size from 1 to `MAX_SLOT`. It places every minted member in one slot of its own, in token order with gaps allowed, then asks whether any count from the last used slot up to the roster ends right before a foreign mint. Several counts may pass for one size (322A passes for 21 to 24 members at size 100). That is fine, since a member's range depends only on the size and its slot index. Two sizes passing is no fit.

It returns the `DropGrid` shape with one range list per minted member, and an `end` at the end of the last used slot, so `mergeGridRanges`, `planGridWrites` and `insideDrop` work unchanged. `gridOf` takes the slot indexes; the full fit passes 0 to n-1.

### The roster is the largest sibling drop

`loadDrop` already reads the sizes of the season's other A drops for `rosterComplete`. It returns their maximum as well. With no sibling there is no roster, and no partial fit.

### The first minted member must hold the first slot

A drop's start is read from its first member's stored range. If that member sat in slot 3, writing its slot would move the start there, the token before it would be unminted, and the next run would find no pinned start. Requiring slot 1 keeps the start where it was. In the replay it cost one snapshot and no known serial.

### The start must follow another collection's block

A drop is start-pinned when the token before it is another collection's mint, and a separator inside the first member's own slot passes for that while the blocks below it are unminted. A stored range is no proof, since discovery stops at the same separator. Blocks are 100 tokens and at most 15 separators sit between them, so below such a separator the tokens 16 to 101 before the start are the member's own. A partial fit asks for another collection's mint among those.

With real discovery over synthetic drops, up to 174 of 257 fits had a wrong start before this rule, and none of 7,921 after it. In the replay the rule holds back 10 of 82 partial fits, all of them right: the first slot was still empty (Autumn26 244A) or the last tokens before the drop had not minted (Cream02 356A at 16 to 23 members). Those drops keep today's behaviour until such a mint arrives.

### The region reaches the end of the roster

The member at index i holds slot i or a later one, so no working size is larger than the smallest of its first token's distance from the start divided by i. `partialReadUntil` reads the roster's slots at that size. Stopping 5,000 tokens past the highest mint left the true size's end unread and made a wrong size look like the only one.

### Only a multiple of 10 is written

A separator that Cosmo reserved but never minted can sit right before or after a drop. The start or the end is then a token off, the true size fails, and an odd one such as 101 can pass alone. In a simulation with 90% of those separators minted, 9 of 643 partial fits were wrong. Refusing odd sizes left 2 wrong of about 2,000, and in the replay of real drops it changed nothing. Every size still competes, so 101 beside 100 stays ambiguous. Full fits keep odd sizes, since the whole roster proves them (Atom02 352A is 73).

### A token in another slot past the closing mint

Such a token can be a restock, or show that the size is too small. Its size still counts as working, so it makes a second size ambiguous, but it is never written alone. In the replay, writing it gave two more fits and both were wrong: Summer25 203A at 4700, where the finished drop has 5000.

### The open-drop step writes without marking

`settleDrop` accepts a fit that is complete, or partial. Only a complete one passes the members' ids to be marked. A partial fit is recomputed on every run, so it is logged only when it writes something. Its conflicts and shifts are tallied only then too, since the confirmed-serials step already reports them on its own schedule.

## Risks / Trade-offs

- [A wrong partial fit renumbers a whole drop] → The four gates, the single slot size, and anchors that outrank the grid. `shiftedSerials` already warns on every write that moves shown serials.
- [The replay knew more than the worker will: it used today's drop sizes as the roster, and counted the drop's own final size too] → The roster here comes from other drops only, so a drop larger than any before it gets no partial fit past that size. The dry run uses the real code.
- [Shown serials can move while a drop is minting] → They move once, to the slot; today they stay wrong.
- [A later mint can make a second size fit, and the drop falls back to discovered ranges at its next rediscovery] → Accepted, as for full fits today. The open-drop step writes nothing for a drop that does not fit, so it never undoes one.
- [A partial fit holds its members back from the member grid, as a full fit does] → The dry run lists any member run that changes to held.

- [The longer read can let a full fit see an end it could not see before] → Only for a drop short of its roster, and still a single size; the dry run lists any such fit.
- [A restock can make discovery snap the first member's start later and unpin the drop] → Accepted, as for full fits today: no fit, and discovered ranges.

- [With 5,000-token slots, 24 members and up to 15 separators a block, the read can still end before the drop does] → No difference was found with 1 to 3 separators a block, and the 5,000-token drops seen so far (Summer25) have a roster of 8.

## Migration Plan

1. Run `script/drop-grid.ts` dry for every season from `main` and from the branch, read-only on production with the worker's `COSMO_OBJEKT_WRITES`, and compare.
2. Share the list of moves with the owner, then deploy the worker. The next populate run writes the open drops.

Rollback: revert the worker. Ranges already written stay until a rediscovery; restore one collection with `script/renumber-serials.ts`.
