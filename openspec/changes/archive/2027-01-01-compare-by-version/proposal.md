# Proposal

## Why

Compare looks only at which objekt an entry is, not at its version. A want for JiWoo 107Z as RS therefore counts as met by a profile or a list that holds only the Original, and "Show unowned" hides exactly the reprint the owner still needs. Trade already keeps the two apart, so the two answers disagree.

## What Changes

- **A list compared with a profile or a list goes by version.** An Original matches an Original, and RS matches RS.
- **An entry that names no version matches either**, as today: a want for Any, an entry of a general list or of an unlinked have list, and an unlinked sale entry whose owner never said a version.
- **Where the entry is a copy, the copy decides**, with or without its serial shown.
- **A want list with an exact version ignores its own rule for Any** of the same objekt, as matching does.
- **A copy too new to be marked** matches only an entry that names no version, for up to about 25 minutes.
- **Collections that can't be a reprint** compare exactly as today.

No new control and no new text. The result shows the RS chip, or the version of a want, as the list does without Compare.

Routes: `/list/$slug` and `/@$nickname/list/$slug`.

## Non-goals

- Compare on `/market`. It answers "is this for sale" per collection, and Market does not know versions until `market-by-version`. That change says what it does there.
- Compare with my lists on Trade, which already goes by version.
- A choice to ignore versions, and a message that the other version was found. Nothing on Trade hints at the other version either.
- Counts. A list that wants 3 is still met by one copy.
- `/api/v1`, which has no compare.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-compare`: what counts as the same objekt in a comparison.

## Impact

- `packages/api`: `services/compare.ts`, one new pure module `lib/compare-version.ts` with its test, and a line in `docs/lists.md`.
- `apps/web`: nothing. The request and the response keep their shape.
- No migration, no cache key, no worker or indexer change. Only the web is deployed.
- Independent of `market-by-version`: either can ship first.
