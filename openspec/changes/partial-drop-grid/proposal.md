# Proposal

## Why

The drop grid assumes every member of a drop has minted, so it finds nothing while members are missing. Discovery then starts a member's range right after its neighbour's last mint when no foreign token separates them, and that member's serials come out too high. Cream02 322A is the live case: 12 members of a likely 24 had minted a week after its first mint, no slot size fitted, and Nien's serials were 2 too high until an anchor was added by hand on 2026-12-23.

The slot size can be found without knowing how many members there will be. A read-only replay of about 95 past A drops, cut off at different mint stages with their known serials hidden, gives for the 366 snapshots with members missing:

| | Today | With this change |
|---|---|---|
| Snapshots fitted | 23 | 99 |
| Known serials right | 1,156 | 3,512 |
| Known serials wrong | 38 | the same 38 |

One serial can count in several snapshots. The first version also fitted an 8-member unit drop wrongly (Atom02 368A). The two minimums below were added after seeing that, so they are not independent evidence.

## What Changes

- When the drop grid finds no slot size and the drop is short of its roster, the worker tries again with the member count unknown, from the minted members up to the roster. It accepts a **partial fit** only when exactly one slot size works.
- A partial fit needs a start pinned by a foreign mint, the first minted member in the first slot, at least 5 minted members, at least half the roster, another collection's mint in the block before the start, and a size that is a multiple of 10.
- Each populate run writes a partial fit for a drop in its first 7 days, so serials are corrected while members are still minting. After that, a member gets its slot when its collection is next rediscovered.
- A partial fit never records a fit time, so the drop still reads as open until its whole roster has minted.
- V1 serials, manual anchors and Cosmo reads still outrank the grid.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: adds the partial fit and its rules, and lets the open-drop step write it.

## Impact

- Routes: none. The change is in `apps/worker` only.
- Code: `lib/drop-grid.ts` (the fit), `job/serial-grids.ts` (when to try it), `job/populate-serial.ts` (the open-drop step), `script/drop-grid.ts` (the report), and `docs/offline-serials.md`.
- Data: on production, deploying it can move serials of drops under 7 days old, and of older ones at their next rediscovery. In the replay's final state it newly fits Cream02 322A and Summer25 203A and 204A, and puts no known serial wrong. The dry run lists every move before the deploy.
- No migration and no new dependency.

## Non-goals

- The 38 serials the current fit gets wrong when few members have minted. That fit is unchanged.
- Drops whose layout no equal slot explains: the Cream02 306A restock, and the November wave of 334A to 337A.
- Refitting drops older than 7 days on a schedule.
- The site's open-drop note and estimate, which keep following the fit time.
