# Proposal

## Why

A want can name a version since `want-a-version`, and an entry of an unbound sale list since `original-and-reprint-price`. Their list pages are the only ones that can hold both versions and have no Version filter. Someone with a reprint to give can't see which wants of a list take it.

Few lists name a version today: 15 of 2,112 want lists and 2 of 271 unbound sale lists (production, 2026-12-31). RS is not announced yet, and the owner wants the filter there when it is.

## What Changes

- **A want list** gets the Version filter of the other list pages, while it holds an objekt that can be a reprint. It follows the rule Trade has for a want side: RS keeps the wants for RS and the wants for Any that a reprint can meet; Original keeps the wants for Original and for Any.
- **An unbound sale list** gets it while an entry of it names a version. An entry whose owner never said a version shows under All only, unless its collection has no reprint: then it is an original.
- The URL parameter, chip, Reset and place are those the other lists have.

Routes: `/list/$slug` and `/@$nickname/list/$slug`.

## Non-goals

- **General lists and unbound have lists.** Their entries can't say a version, so there is nothing to filter.
- **Rule tiles.** No filter narrows them today, and this one doesn't either.
- **Show my matches with a version chosen.** It keeps finding what the viewer can give in either version.
- Trade, Market, profiles and bound lists, which have the filter.
- `/activity` and the objekt pickers.
- New text, a changelog entry, an API or a database change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-reprints`: which lists offer the Version filter, and what it matches on an entry that names no copy.

## Impact

- `apps/web`: `features/list/list-view.tsx` and one pure function in `features/list/` with its test.
