# Proposal

## Why

In parts of Atom01, serials count down as token ids go up. `atom01-chaeyeon-107a` runs #3820, #3819, #3818 on tokens 123874 to 123876, then #3816 on 123878. The worker always counts up from the nearest known serial, so 123877, minted in August 2026, shows #3819. It is #3817, and #3819 belongs to the token two before it.

Where the known serials on both sides of a token fit a count-down exactly, its serial is certain. Hiding each of the 10,388 Atom01 v1 serials in such a place and working it out from its neighbours, read-only on 2026-12-24, gave 10,388 right answers. Today's rule gives none.

13 objekts minted since the v1 cutoff sit in such a place. All 13 are wrong, by 2 to 10, and 6 of them repeat another objekt's serial.

## What Changes

- Between two neighbouring anchors whose serials fall by exactly the token distance between them, an objekt takes the lower token's serial minus its distance to it.
- Everything else is numbered as today.
- After the deploy, the 13 collections are renumbered once with the existing script, since Atom01 rarely mints and a collection is only renumbered when it does.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: adds how an objekt between two anchors that count down is numbered.

## Impact

- Routes: none. The change is in `apps/worker` only; the site reads the rewritten serials as before.
- Code: one branch in `computeOfflineSerials` (`lib/serial-math.ts`), its tests, and `docs/offline-serials.md`.
- Data: 13 serials in 13 collections move, once the owner approves the write. No v1 serial changes.
- Other seasons: none is affected. Of all the other seasons with v1 serials, only Binary01 has neighbours that count down, two pairs in one collection, and each pair is on adjacent tokens with nothing between.
- Independent of `close-serial-gaps`, which leaves Atom01 out.
- No migration and no new dependency.

## Non-goals

- Tokens at the edge of a count-down run, where only one side counts down. Continuing the run was right for 1,819 of 2,189 hidden serials (83%), too few to show as exact. Two repeated serials stay for this reason: `atom01-hyerin-105a` 48629 (#647, really #551 or #651) and `atom01-jiwoo-108a` 95111 (#3078, probably #3076). A reported serial can settle either through `script/serial-anchor.ts`.
- Using a Cosmo read at such an edge. It does not fit beside the v1 serials there, so it is reported as a conflict, as today.
- The 10 other late Atom01 mints whose neighbours fit neither direction.
