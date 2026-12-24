# Proposal

## Why

When a known serial shows that a collection's earlier reserved ranges hold too many or too few tokens, the worker numbers from that serial onwards and leaves the earlier ranges as they are. It can already correct them: `closeAnchorGaps` repairs an anchor gap when exactly one place explains it. But that runs only when the ranges are rediscovered, and a new known serial does not cause a rediscovery.

Atom02 KimLip 301A showed the cost. A Cosmo read on 2026-11-20 (token 24488027 is #4016) proved its first range 1,200 tokens too long. The first 274 minted objekts kept serials 1,200 too high, three of them repeating a later objekt's serial, until a script was run by hand on 2026-12-24.

A read-only check of all 1,573 block-season offline collections on 2026-12-24 found one more that would move: `cream02-s3-x-s23-601a`, where 8 serials are 100 too high.

## What Changes

- When the worker renumbers an offline collection from its stored ranges, for a new mint or a new Cosmo read, it first looks for an anchor gap. If exactly one place explains the gap, it corrects the ranges and renumbers in the same run.
- The same happens when an operator adds or removes a manual anchor. The dry run shows the range that would change.
- The rules for which gaps may be closed become part of the spec, which does not describe them today. They change in one point: a range where nothing has minted counts as a possible place, instead of ruling every place out.
- A closed gap is logged with the old and new range, and counted in the hourly line.
- An error in one collection no longer ends the whole offline run.
- No Cosmo call is added. The check reads the indexer only.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: when an anchor gap is closed, the rules for closing one, and how it is reported. An anchor can now move serials in the ranges before its own.

## Impact

- Routes: none. The change is in `apps/worker` only; the site reads the rewritten serials as before.
- Code: `job/serial-batches.ts` (one shared step), its callers `job/populate-serial.ts` and `job/confirmed-serials.ts`, `script/serial-anchor.ts`, `script/renumber-serials.ts` (the report), and `docs/offline-serials.md`.
- Data: with today's ranges, 8 serials of one collection move by -100. `atom02-lynn-301a` gains two blocks in ranges where nothing has minted, so no serial moves for it. Each happens at that collection's next mint or read.
- Needs `cosmo-reads-fit-any-batch` archived first, since this delta changes a requirement that change also changes.
- No migration and no new dependency.

## Non-goals

- Gaps that more than one place could explain. 17 collections have one, with 12,421 minted objekts in the ranges before it (Atom02 JinSoul 302A among them). Some of those serials are probably wrong, but nothing says which. `script/anchor-gaps.ts` lists them.
- A gap in a collection whose ranges a drop or member run sets, for example when a restock's read disagrees with the slot. The read numbers its own range and the slot stays, so the two can repeat a serial. No collection has this today.
- Collections with no known serial: nothing shows that their ranges are wrong.
- Atom01 to Ever01, where the block rules do not hold, and online collections.
- Finding out why discovery stored a range that was too long.
- A full refit of the ranges on every renumbering (see design.md).
