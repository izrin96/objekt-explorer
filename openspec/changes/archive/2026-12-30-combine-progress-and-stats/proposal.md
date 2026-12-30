# Proposal

## Why

A collector who opens a profile's Progress tab wants to know how complete each member is, and then what is missing. Today a click on a member replaces the chart with a long page of closed rows, one per class in each season, so no view shows all seasons and classes at once. The Statistics tab repeats the same member chart and adds only two pie charts.

## What Changes

- **One tab.** Progress and Statistics become one tab named Progress, at `/@<nickname>/progress`. An old `/@<nickname>/stats` link goes there with its filters.
- **A bar for every member**, best percent first, with percent, collected and held beside it. "Best member" and "Closest to complete" go.
- **A table per member.** A click on a member opens a table under the bar, with a row per season and a column per class. One member is open at a time.
- **The objekts of a cell.** A click on a cell shows that season and class's objekts below the table, the missing ones faded. A Missing only switch hides the ones the profile holds.
- **Held counts in place of the pie charts.** Each member's row says how many objekts are held, and the Overall row opens into a list by season that says it for each season.
- **Two counts with two names.** Collected counts each collection once, without Welcome and Zero. Objekts held counts every copy of every class.
- **The address keeps the open member and cell**, so a shared link and the back button return to the same view. A shared link also scrolls to the open member.
- **The Member filter only narrows the list.** With one member picked, that member's table is open, so old links still show their detail.

Routes: `/@$nickname/progress` and `/@$nickname/stats`. The tab row changes on every page of a profile.

## Non-goals

- A change to the API, the database or what the browser loads.
- A change to which collections count, or to the list of unobtainable ones.
- A comparison of two profiles, or progress over time.
- Keeping Missing only in the address.
- Filtering by a click on a season in "By season".
- A changelog entry, until the owner asks for one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-profile`: the tabs of a profile, and what the Progress tab shows. "Trades, progress and statistics" is split: "Activity history tab" keeps the transfer list, and the Progress tab gets requirements of its own.

## Impact

- `apps/web/src/features/profile/progress/`: a new member list, season and class table and Overall lists. `shape-progress.ts` changes and gets tests, which it lacks today.
- `apps/web/src/features/profile/stats/` goes, and `routes/@{$nickname}/stats.tsx` becomes a redirect.
- `features/profile/profile-tabs.tsx`, `profile-pending.tsx`, `tab-route.ts` and `features/filters/long-tail.ts` lose their Statistics entries.
- `recharts` and `components/ui/chart.tsx` stay: Market's price history and the staff tracking page use them. The Progress tab no longer loads them.
- `features/objekt/objekt-card.tsx`: the caption of a faded card is easier to read. The card is shared, so this also shows in the Collection tab, lists and Trade.
- New and removed strings in en, ko and ja.
- A web deploy only.
