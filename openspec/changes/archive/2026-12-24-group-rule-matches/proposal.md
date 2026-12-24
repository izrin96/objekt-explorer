# Proposal

## Why

A user reported (2026-12-22, `design/backlog.md`) that "Only what they want" shows them their whole wallet. The partner had added a few wants by hand and also a broad rule, "any FCO", for offers that aren't a priority. A rule's collections are stored like any other want, so the few objekts the partner most wants are lost among hundreds of rule matches.

## What Changes

The change covers You give's picker in the offer builder at `/trade/@<handle>/offer`, which also hosts counters.

- While "Only what they want" is on and the want list holds both kinds, the picker shows two groups: "Wanted by name" first, then "Wanted through a rule".
- A collection that is both added by hand and matched by a rule counts as added by hand, and shows once.
- "From your have lists" stays at the top. While the picker is grouped, it holds only collections added by hand, so rule matches on the sender's have lists don't push the partner's named wants down.
- Sort orders each group on its own. Loading more finishes the first group before the second starts.
- A want list that holds only rules, or no rule, looks as it does today.

Nothing is hidden: a rule match is still a valid give, and stays pickable.

## Non-goals

- No switch that leaves rule matches out. Grouping was chosen over it (2026-12-24).
- No change to what the switch keeps to, its default, or when it is locked.
- No grouping in You get's picker under "Only what I want", in the composer's Add objekts, or in Trade's matches and prefill.
- No change to the marks on picked objekts ("Not on their Want", "They want 3") or to what the server accepts.
- Prio on a rule doesn't order anything inside its group.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: new requirements for the two groups in You give's picker. "Offer builder" and "Sorting keeps collections whole" change to point at them.

## Impact

- `packages/api`: the offer picker's reads (`services/offer/picker/mine.ts`, `shared.ts`), its sort SQL and its cursor. `offer.candidates` gains one optional answer field, and the picker's cursor one optional field. Both are internal to the app, not part of `/api/v1`.
- `apps/web`: `features/offers/offer-picker-grids.tsx` and `picker-view.ts`, plus two messages in `en`, `ko` and `ja`.
- `list.addCandidates` shares the paging query and must answer as before.
- No migration, no worker change.
- `want-count` and `whole-post-ratio` also add to `web-trade-offers`, but touch none of the requirements changed here, so the archive order doesn't matter.
