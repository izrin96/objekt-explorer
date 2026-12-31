# Proposal

## Why

Someone who builds a trade post looks through objekts that can't matter: ones they already own when they pick what they want. A collector told us the pickers are "sadly still the same clutter" after Sort and Hide not transferable came to Add objekts.

Routes: `/trade/new` (New post and Edit post, Add objekts).

## What Changes

- **Want side, marks.** In Add objekts on a want side, a collection already added to the list by hand reads "On this list" and can't be ticked, as on a have or sale side. Today it can be ticked and the add skips it.
- **Want side, "Hide ones I have".** A new switch leaves out every collection the viewer holds on any linked Cosmo profile. When it hides everything, the sheet reads "You have all of these" with Turn off.
- The switch sits with the other controls behind Filters on a phone. It starts off and is remembered in the browser. It never drops a tick or changes what may be added.

Each part ships alone, in this order. No migration.

## Non-goals

- An Original or RS filter in the pickers, colour, rarity, and more sorts.
- You get's picker: "Only what I want" already narrows it.
- "Only extras" on a have or sale side and in You give. It was step 3 here and moved to `offer-builder-rework` on 2027-01-01, with its requirements, tasks and timing, since that change replaces You give's picker.
- Sort on a want side.
- The profile page's Add to list, the All objekts sheet, and chat's Attach objekt.
- Rules on a want list. They keep their own "Skip ones I own".

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: what Add objekts shows on a want side (marks, Hide ones I have).

## Impact

- `apps/web/src/features/trade/composer/`: the sheet and its two grids, and a new pure module for the want side's rows.
- `apps/web/src/stores/settings.ts`: one setting, for Hide ones I have.
- `packages/api`: a read of the collections the caller holds on all linked profiles (`compare.linkedHeldSlugs`), not in the public API.
- Messages in en, ko and ja.
- The read is timed read-only on production, on the biggest holders, before its deploy.
