# Proposal

## Why

An original and a reprint (RS) are different objekts to collectors. Profiles and linked lists already have a Version filter, but Trade has none. rin.t, who only wants to buy RS, must look through every sale post to find them.

## What Changes

- **A Version filter on Browse and For you**: All (default), Original or RS. It is the dropdown, the `version` parameter and the chip that list pages use, and Reset clears it.
- **Have and sale sides**: RS keeps copies marked RS. Original keeps copies known not to be RS.
- **Want sides**: RS keeps wants for RS, and wants for Any where the collection can be a reprint. Original keeps wants for Original and for Any.
- **A collection that can't be a reprint** is Original, even when the entry names no copy.
- **Not known yet**: a copy too new to be marked, or an entry with no copy, shows under All only. On profiles and lists, Original still shows a copy that is too new.
- **On For you, a want must be one the viewer can meet in the chosen version.** With RS chosen, a want the viewer could only meet with an Original is left out.
- **It only narrows what shows**, as the other filters do: the shown count, "See all N", "none match", and no post with nothing left. With WTS or WTB, what is left must be on the side that type names, so WTS and RS lists people who sell a reprint. Match counts and who can swap stay the same.
- **Hidden where it can do nothing**: when none of the viewer's selected artists has reprints.
- **Public API**: `GET /api/v1/trade/people` takes an optional `version`.

Routes: `/trade`, `/trade/for-you` and `/api/v1/trade/people`.

## Non-goals

- A version in the "+N" sheet. It keeps showing the whole list and says so.
- A version on the objekt drawer's Trade link and its post counts.
- A version on an offer's ask. Make offer for this objekt still names a collection, so the builder may pick an Original (design.md, Risks).
- A Version filter on want lists, `/activity` or Market, and a version on a rule.
- A changelog entry, until the owner announces RS.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: the filter, what it keeps on each side, and where it sits.
- `web-reprints`: Trade offers the Version filter too, with its own rule for a copy whose version is not known.
- `api-openapi`: `version` on the Trade feed.

## Impact

- **Archive `want-a-version` first.** These deltas are written against the specs as they read after that archive, and they rely on `web-want-versions`, which it creates. It changes none of the requirements modified here. "Filters" keeps its text, since the new requirements add to it (design.md, Decision 9).
- `one-ratio-per-post`, `honest-post-kinds` and `name-cancelled-offer-objekt` modify none of them either, so their order does not matter.
- `packages/api`: `schemas/trade.ts`, `lib/trade-feed.ts`, `lib/trade-people-order.ts`, and `services/trade/feed/` (`posts.ts`, `people.ts`, `query.ts` and one new file).
- `apps/web`: `features/trade/` (`browse-search.ts`, `browse-filters.tsx`, `browse-view.tsx`). No new strings.
- `packages/lib` and `apps/worker`: the opening time of the reprint sale moves to `packages/lib/src/reprint.ts`. What the worker does is unchanged.
- No migration, no change to a stored payload, one new cache key. Only the web is deployed.
- One new read of the lists on Trade, about once a minute and only while someone uses RS. It is timed on production, with the owner's go-ahead, before the release.
