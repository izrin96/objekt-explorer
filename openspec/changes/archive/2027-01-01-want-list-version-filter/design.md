# Design

## Context

`filterObjekts` compares `versionOf(objekt)` with the version chosen. An entry that names no copy and says no version has none, so either choice drops it. That is right for Show missing on a profile and wrong for a want for Any.

`list.listEntries` leaves out the rows a rule wrote, and by hand a want list never holds Any beside an exact version (`web-want-versions`). So on this page every Any is a real want, and there is no covered want to leave out, as Trade has to.

## Decisions

### 1. The rule is Trade's

`keepsVersion` (`packages/api/src/lib/trade-feed.ts`) already answers this for a post, and a list and its post must not disagree. The web can't import `@repo/api/lib`, and that function reads cached post entries, so `features/list/` gets its own, for an entry that names no copy:

| The entry | Original | RS |
| --- | --- | --- |
| says a version | when it is Original | when it is RS |
| can't be a reprint (`canBeReprint`) | yes | no |
| a want for Any | yes | yes |
| on a sale list, no version said | no | no |

*Alternative: RS keeps only wants that say RS.* It hides nearly every want a reprint can meet, since Any is the default, and disagrees with Trade.

### 2. The list view applies it, not `filterObjekts`

As Market does: on a list whose entries hold a version (`holdsVersion`) the list view narrows the entries by the version, and hands `filterObjekts` the other filters. `filterObjekts` can't tell a want from a missing row of a profile, and every other page keeps its answer.

### 3. When it shows

While it can do something, or a version is chosen, so that a shared link can be undone. A page opened with a version keeps it until it is left: a control that goes as All is chosen drops the focus. It can do something:

- on a want list, when an entry can be a reprint;
- on an unbound sale list, when an entry names a version. With none, RS would empty 269 of 271 such lists.

It is read from the list's own entries, before the other filters and in Compare too, so it does not come and go while they change. A link straight into Compare reads no list, and goes by the entries compared. It shows once the entries are there: until then nobody knows, and a filter that leaves again is worse.

## Risks / Trade-offs

- [Under RS a want list still shows many tiles with no RS on them] → They do take a reprint. Trade does the same, by the owner's choice.
- [The filter appears after the entries load and moves Edition and Color to the right] → The entries are preloaded with the page, and most want lists have the filter for good.

## After the deploy

- On production, only looking: a want list that names an RS, one that names none, and an unbound sale list with and without versions.
