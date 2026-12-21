# Proposal

## Why

The composer's Add objekts sheet shows one card per copy. Twenty copies of one collection are twenty identical cards to scroll past, with no Sort and no way to hide copies that can't be transferred. The offer picker solved both, and users asked for the same here (backlog, 2026-12-22: "Picker filters when adding objekts to a list" and "Stack copies of one objekt when adding to a have list").

Route: `/trade/new` (New post and Edit post), Add objekts on a have or sale side.

## What Changes

- On a have or sale side, Add objekts shows one tile per collection. A collection with one copy you can add ticks it on tap. A collection with two or more opens a serial dialog, and its tile reads "Choose from N serials", then "2 of 5 picked" or "All 5 picked".
- The serial dialog lists each copy by serial, lowest first, with Select all and Clear, and Pick or Cancel. It has no ratio, no per-copy price and no side cap. A sale list's single price, QYOP and note still cover everything added.
- A copy already on the list reads "On this list" and can't be ticked. Today it can be ticked and the add skips it without a word. A tile whose every copy is on the list, or can't be transferred, shows that mark and doesn't open.
- The filter bar gains Sort ("Newest received" or "Collection No.") and Hide not transferable. Both are the offer pickers' own settings, so a choice made in one place applies in the other.
- Pages end where a collection ends, so a stack never splits across a page. Ticks survive changes to search, filters and Sort.
- The Ticked tray shows one thumbnail per collection with an "×N" badge. Its untick control unticks every copy of that collection.
- When Hide not transferable leaves nothing to show, the sheet says so and offers to show them.

## Non-goals

- Want sides. They pick collections, so they keep today's grid, with no Sort and no Hide not transferable.
- The All objekts ("+N") sheet, which lists a side's entries, not holdings.
- Flags for copies in a trade in progress or in an open offer. A have list may list them, as today.
- The rule-match idea left in the backlog's "Only what they want" entry.
- The profile page's Add to list.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: what Add objekts offers on a have or sale side (stacks, a serial dialog, Sort, Hide not transferable, copies already on the list), and how the Ticked tray shows several copies of one collection. Not transferable copies keep their mark, now on the stack tile or the dialog row.

## Impact

- `packages/api`: a new `authed` read of the list's holdings, built on the offer picker's grouped page (`ownedGroupPage`). It takes the list's slug and answers only its owner, takes the picker filters, Sort and Hide not transferable, and marks each copy already on the list.
- `apps/web/src/features/trade/composer/`: the sheet, its grid, a new pure grouping module with tests, a slim serial dialog, and the tray.
- `apps/web/src/features/offers/offer-picker-grids.tsx`: the Sort and Hide not transferable controls move into a component that both pickers render. Offer behaviour is unchanged.
- Messages in en, ko and ja, reusing the offer dialog's text where the wording matches.
- The read is timed read-only on production for a large holder before deploy.
