# Proposal

## Why

A reported serial stored on an offline collection numbers the tokens around it. That is wrong when the reported objekt is itself out of order.

Cream02 HaYeon 348A looks like that case. The owner has confirmed that Cosmo shows token 29519351 as #38. Counted from the start of HaYeon's range it would be #32, and everything else fits that plain count:

- all 173 Cosmo reads of the 24 Cream02 348A members, HaYeon's 4 included;
- the 10 single tokens of other collections in the drop. Each sits exactly between two blocks of 100, also the 4 after HaYeon, so nothing shows 6 hidden tokens inside HaYeon's range.

Today the worker counts from #38, then has to lose 6 numbers before the first Cosmo read (#2416). If only that token is out of order, 453 shown serials are too high: 451 by 6 (tokens 29519320 to 29520536), 29520541 by 2 (#1224, not #1222) and 29520543 by 1.

This is the best reading of the evidence, not proof. No Cosmo read exists between #38 and #2416, and no other physical drop has shown a token out of order.

## What Changes

- An operator can store a serial for **one objekt only**. That objekt shows it, and no other objekt counts from it.
- A Cosmo read of that same token does not number its neighbours either, so the holder connecting their account does not bring the old numbering back.
- `script/serial-anchor.ts` gets a command for it, a dry run by default like the others.
- "~" (estimated) follows: the objekt itself is exact, and the rest of its range is exact only if something else pins it.
- Deploying moves no serial. HaYeon's stored #38 changes only when the owner approves that write.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: a serial that holds for one objekt.
- `web-trade-offers`: which objekts such a serial makes exact.

## Impact

- Routes: none. Serials change wherever they are shown, once the data step is approved.
- Code: `apps/worker` (`lib/cosmo-anchors.ts`, `lib/merge-tally.ts`, `lib/serial-math.ts`, `script/serial-anchor.ts`, `docs/offline-serials.md`), the type of `collection.serial_anchors` in `packages/db`, and `anchoredSerialIds` in `packages/api`.
- Data: 453 serials of `cream02-hayeon-348a`, in the approved step only.
- No migration (the column is JSON), no new dependency, no Cosmo call.

## Non-goals

- Finding out-of-order tokens automatically. One reported case is not enough to write a rule from.
- Online collections, where a token's own serial already has other rules (`online-swapped-serials` is parked).
- Changing the other stored offline anchor, `cream02-nien-322a`.
- Avoiding a repeated serial. If token 29519357 mints, it will also be #38 by the plain count; the objekt drawer shows each objekt of a repeated serial apart.
