# Proposal

## Why

Someone who builds a trade post or an offer looks through objekts that can't matter: ones they already own when they pick what they want, and their only copy when they pick what to give. A collector told us the pickers are "sadly still the same clutter" after Sort and Hide not transferable came to Add objekts.

Routes: `/trade/new` (New post and Edit post, Add objekts) and `/trade/@{handle}/offer` (You give).

## What Changes

- **Want side, marks.** In Add objekts on a want side, a collection already added to the list by hand reads "On this list" and can't be ticked, as on a have or sale side. Today it can be ticked and the add skips it.
- **Want side, "Hide ones I have".** A new switch leaves out every collection the viewer holds on any linked Cosmo profile. When it hides everything, the sheet reads "You have all of these" with Turn off.
- **Have and sale sides and You give, "Only extras".** A new switch shows only collections the person holds two or more transferable copies of, counted over all linked Cosmo profiles. When nothing is left, the picker reads "No extras to show", says what an extra is, and offers Turn off.
- Both switches sit with the other controls behind Filters on a phone. Hide ones I have starts off and is remembered in the browser. Only extras is off every time a picker opens, so a switch forgotten last week never hides an objekt the partner wants.
- Neither switch drops a tick or a pick, or changes what may be added or sent.

Each part ships alone, in this order. No migration.

## Non-goals

- An Original or RS filter in the pickers, colour, rarity, and more sorts.
- You get's picker: "Only what I want" already narrows it.
- Any rule about how many copies to keep. Only extras chooses collections; it never holds a copy back.
- Sort on a want side.
- The profile page's Add to list, the All objekts sheet, and chat's Attach objekt.
- Rules on a want list. They keep their own "Skip ones I own".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: what Add objekts shows on a want side (marks, Hide ones I have), and Only extras on a have or sale side.
- `web-trade-offers`: Only extras in You give, its empty picker, and what the Filters button counts.

## Impact

- `apps/web/src/features/trade/composer/`: the sheet and its two grids, and a new pure module for the want side's rows.
- `apps/web/src/features/offers/` and `features/filters/picker-view-controls.tsx`: one more switch beside the shared ones, for You give and the composer only.
- `apps/web/src/stores/settings.ts`: one setting, for Hide ones I have.
- `packages/api`: a read of the collections the caller holds on all linked profiles (`compare.linkedHeldSlugs`), and one optional input, `extrasOnly`, on `list.addCandidates` and `offer.candidates`. Neither is in the public API.
- Messages in en, ko and ja.
- Both reads are timed read-only on production, on the biggest holders, before their deploy.
