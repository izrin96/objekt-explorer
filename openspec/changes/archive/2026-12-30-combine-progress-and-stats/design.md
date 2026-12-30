# Design

## Context

Both tabs read `useProfileCatalogue` (`features/profile/use-profile-objekts.ts`), which gives the collections in scope and the held copies, both already filtered in the browser. `shape-progress.ts` has two countings of the same thing: `memberProgress` for the bars and `shapeProgress` for the class rows. The second sorts an objekt under its picked members, or under one member when none is picked, so it can't feed a table for a member who is open but not picked. Neither has a test.

The open class rows live in component state, so no address leads to them. Trade history already adds keys of its own to the filter schema (`profile/trades/search-schema.ts`).

## Goals / Non-Goals

**Goals:**

- One counting for the bar, the table and its totals, so they can't disagree.
- The rules for counts and for the address in pure modules with tests.
- A lighter tab: no chart library on it.

**Non-Goals:**

- A shared table or bar list for other pages. Nothing else needs one yet.
- Virtual rows. The most is one list of members, one table of 9 by 6, and the cards of one cell, which render as today.

## Decisions

### 1. One module counts, and members come from the objekt

`shape-progress.ts` keeps `rankableMembers` (as `listedMembers`) and `catalogueTotals` and gains four functions in place of `memberProgress` and `shapeProgress`:

| Function | Gives |
| --- | --- |
| `memberRows(catalogue, owned, members)` | per member: collected, total, percent, held; members with nothing listed in scope left out; sorted |
| `memberTable(catalogue, owned, member, comparators)` | the seasons, the classes, a cell per pair or none, each cell's items, and the totals |
| `seasonClassTable(catalogue, owned, comparators)` | the same table over every collection given; `memberTable` calls it for one member, and Overall reads its seasons and classes |
| `withHeld(seasons, owned, compareNewestSeason)` | the season counts with the copies held of each, plus a season where only Welcome or Zero is held |

An objekt belongs to a member when its `members` holds the name, or its `member` when `members` is empty, as `filterObjekts` reads it. Copies are counted with `copiesIn`, which also handles the Spin address, where a row stands for many copies. `shapeProgress` drops a second entry with the same `collectionId`; the bars never did. A slug is made from that id, so the new functions count slugs and do not repeat the check.

The table is built only for the open member. The rows go over the catalogue once.

Alternative: build every member's table and sum it for the bar. Rejected: 24 tables to show one.

### 2. A percent rounds down

Today `toFixed(1)` turns 2,999 of 3,000 into 100.0%. One helper rounds down, to one decimal in a row, and to a whole number in the table, where there is no room for the decimal.

The helper multiplies before it divides: `Math.floor((collected * 1000) / total) / 10`, and `Math.floor((collected * 100) / total)` for the table. Rounding down a percent that was divided first is wrong for some exact values, because the division falls just short: 23 of 40 gives 57.4 and 29 of 50 gives 57. So it takes the two counts, never a percent, and `pct()` goes with the old functions.

It returns nothing for a total of 0, and the caller shows a dash.

### 3. The address: `open` and `cell`

`/@kaede.k/progress?cell=Binary02-First&open=SeoYeon`

- `progress/search-schema.ts` extends `filterSearchSchema` with the two optional strings, as Trade history does. They are not filters: Reset, the chips and the filter count never see them, and `useSetFilters` carries them along because it spreads the previous search.
- `cell` is the season, a hyphen and the class, split at the first hyphen. No season name has one.
- A pure `openView(search, rows, pickedMembers)` in `progress/open-view.ts` returns the open member or Overall, and the cell to look for. It holds every rule of the spec: one picked member wins, `open` matches in any letter case, and `cell` counts only when `open` names the open member. So every press on a cell writes both keys, also with one member picked.
- Opening and closing replace the history entry, as filters do (`useSetFilters`), with `resetScroll: false`. Back leaves the page, and coming back finds the table as it was.

Alternative: a history entry per press. Rejected: ten cells looked at would be ten presses of Back to leave.

Alternative: use `member` for the open member, as today. Rejected by the owner: the filter only narrows.

### 4. Opening does not move the pressed row

When a member above closes, the page above the pressed row can lose over 1,000 px. Scroll anchoring would correct it, but not every browser has it, and it gives up when the focused part changes. The view notes the row's `top` on press and, in a layout effect once the new table is in, scrolls by the difference. For the same reason the table opens with no height animation.

A shared link does scroll. The list arrives after the router has put the page at its top, so the view does it itself: a layout effect that runs once, when the list first shows, calls `scrollIntoView({ block: "start", behavior: "instant" })` on the open row, which has `scroll-mt-18` as other scroll targets do. It runs only when all of these hold:

- `open` on the address names the open member, or Overall while its row shows. A link with only `member` opens at the top, as today.
- The router has no saved position for this history entry, read on the first render with `useElementScrollRestoration({ getElement: () => window })`, as `use-window-virtualizer-restore.ts` does. So Back and a reload return to where the visitor was.
- `window.scrollY` is 0, and no wheel, touch, key or pointer input came while the list loaded, so a visitor who scrolled is left alone. The same input also stops the restore after a reload.

The router saves a position only after a scroll. A visitor who opened a member without ever scrolling, left and came back, is therefore brought to that row. Accepted: it is the row they had open.

### 5. With one member picked, the row is not a button

The table is open because of the filter, so a way to close it would need a third value on the address ("open: none") for no gain. The row shows the same facts as plain text, with no caret.

### 6. The Class filter leaves out Welcome and Zero

`hideEtcClasses` stays, as on today's Progress tab. The page is about completion, and either class alone would empty the member list. An old Statistics link with `class=Welcome` still works: its chip shows and can be removed, above the empty state.

Alternative: offer both, as Statistics does. Rejected: a choice that leads to an empty list.

### 7. A complete cell has a neutral check

`DESIGN.md` gives green one meaning, verified, and keeps the page free of large colour. A profile close to complete would have most of a table in green, for something nobody verified. So the check is the muted bold `CheckIcon` of today's page. It takes the bar's place, since a full bar says the same, and a check beside the bar pushed the bar off the centre of its number.

### 8. Bars are plain elements

| Bar | Colour | Thickness |
| --- | --- | --- |
| Overall row | ink | 12 px |
| Member row | the member's colour, with the `ring-foreground/15` edge the swatches have, so JiWoo's yellow shows on white | 8 px |
| Cell | ink, 48 px wide at most | 3 px |
| Season or class in Overall | ink; season colours stay out of the chrome | 6 px |

Every value stands in text beside its bar, so bars are `aria-hidden` and need no tooltip. The same goes for the pie charts' share in percent, which goes: a count and a bar say it. A bar over 0% is at least 2 px wide.

`Meter` is not used in rows and cells: they are buttons, whose children a screen reader does not enter. Their names carry the numbers.

Alternative: keep `MemberProgressChart` (recharts). Rejected: a chart's bars are not buttons, and a table can't open between two of them.

### 9. Layout

From top to bottom: the filter bar, the member list with Overall as its first row.

- **Overall** is a row, not a card. The owner chose it on 2026-12-30 over the built card, which was 1,390 px wide with little in it and pushed the members down. It uses the grid of the member rows, so its numbers line up with theirs. Nothing on the page explains the two counts: the owner prefers less text (2026-12-30).
- **Overall opens** into "By season" and "By class" (the owner asked for both on 2026-12-30), side by side from 48rem and stacked below. It is two lists, not the members' season and class table: counts such as 3,696/7,699 in six class columns do not fit 390 px, and one cell could hold hundreds of cards. It opens on a press because 24 lines in view would push the members down.
- **A member row** is one line: swatch, name, bar, percent, collected, held, caret. The number columns have fixed widths so the bars share both ends. Where the list is too narrow for a useful bar (a container query, about 560 px), the row takes three lines: name and percent, bar, collected and held. The DOM order is the reading order in both.
- **The table** is `components/ui/table.tsx`, inside a `ScrollArea` marked `data-overflow-ok`, which scrolls it sideways and fades the right edge only while a column is hidden there. Season names sit in a sticky first column with the card's colour behind them. Cells are at least 40 px high.
- **On a phone the table runs to both edges of the screen** (`-mx-5`). Measured with the site's font at 11 px headings and 4 px of padding on each side:

  | Screen | Inside the page margins | Edge to edge |
  | --- | --- | --- |
  | 390 px | scrolls 12 px | fits, 8.6 px between Premier and Motion |
  | 360 px | scrolls 42 px | scrolls 12 px |

  The mock's headings almost touched because it had 1 px of padding there. Class names are data and are not translated, so ko and ja change only Season and Total.
- **Cards** keep `ObjektGrid`, `ObjektCard`, the add-to-list menu and the drawer of `ClassCard`, in a region named with `progress_section_aria`.
- **Held by season** is a number on each line of "By season". It was a section of its own below the members; the owner chose to fold it in on 2026-12-30, since both listed the same seasons. Where the list is narrower than 28rem, collected and held take a second line. With one member picked there is no Overall row, so no held count by season, only the one on the member's row.

### 10. Buttons in a native table

Each cell that exists holds a `<button>` with `aria-expanded` and `aria-controls` for the cards' region; the member row's button has the same for its table. Tab goes through the cells in order, up to 54 of them.

Alternative: one Tab stop with arrow keys (the grid pattern). Rejected for now: it takes over the arrow keys screen readers use to read a table, and it can be added later without a change to the address or the look.

### 11. Missing only is component state

It sits in `ProgressView`, so it lives through a change of cell or member. The address does not have it. The Collection tab's `missing` filter means something else (add the missing ones to the grid) and keeps its meaning.

### 12. `/stats` stays as a redirect

`routes/@{$nickname}/stats.tsx` keeps `validateSearch` and throws `redirect({ to: "/@{$nickname}/progress", params, search, replace: true })` in `beforeLoad`, as other moved pages do. The status stays the router's default, a temporary redirect: a browser keeps a permanent one, and then it can't be taken back.

### 13. New strings

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `progress_collected_value` | {owned} of {total} | {total}개 중 {owned}개 | {total}種中{owned}種 |
| `progress_held_count` | {count} held | {count}개 보유 | {count}枚所有 |
| `progress_by_season` | By season | 시즌별 | シーズン別 |
| `progress_by_class` | By class | 클래스별 | クラス別 |
| `progress_total` | Total | 합계 | 合計 |
| `progress_table_label` | {member} by season and class | {member} 시즌·클래스별 진행률 | {member}のシーズン・クラス別達成状況 |
| `progress_row_aria` | {member}, {pct}, {owned} of {total} collected, {held} held | {member}, {pct}, {total}개 중 {owned}개 수집, {held}개 보유 | {member}、{pct}、{total}種中{owned}種を収集、{held}枚所有 |
| `progress_cell_aria` | {season} {class}, {owned} of {total} | {season} {class}, {total}개 중 {owned}개 | {season} {class}、{total}種中{owned}種 |
| `progress_cell_complete_aria` | {season} {class}, {owned} of {total}, complete | {season} {class}, {total}개 중 {owned}개, 완성 | {season} {class}、{total}種中{owned}種、コンプリート |
| `progress_no_class_aria` | No {class} in {season} | {season}에 {class} 없음 | {season}に{class}なし |
| `progress_pick_cell` | Pick a cell to see its objekts. | 칸을 선택하면 오브젝트를 볼 수 있습니다. | マスを選ぶとObjektが表示されます。 |
| `progress_missing_only` | Missing only | 미보유만 | 未所有のみ |
| `progress_nothing_missing` | Nothing missing here. | 여기에는 미보유 오브젝트가 없습니다. | ここに未所有のObjektはありません。 |

`progress_empty_hint` is shorter: "No collection matches these filters." `filter_season` and `filter_member` head the first column and the list. The `stats_*` keys, `page_titles_profile_stats`, `profile_tabs_statistics`, `progress_best_member`, `progress_closest_*`, `progress_to_go` and `progress_class_complete` go; the structure test fails on a string nobody uses.

## Choices made in this plan

The owner was shown the main ones on 2026-12-30 and asked for one change: a shared link now scrolls to the open member (Decision 4). Each of the rest is easy to undo.

1. The Class filter leaves out Welcome and Zero (Decision 6).
2. The check is neutral, not green (Decision 7).
3. With one member picked, their table can't be closed (Decision 5).
4. No table is open at first. The mock opened the best member's.
5. Opening and closing add no history entry (Decision 3).
6. Missing only is not in the address, and is off again after a reload (Decision 11).
7. Missing only still shows unobtainable objekts the profile lacks, as the Collection tab's Show missing does.
8. A cell of only unobtainable objekts reads 0/0 with no check.
9. A member with nothing in scope has no row. Today they show as 0/0.
10. Percents round down (Decision 2).
11. The table runs to the screen edges on a phone, and scrolls sideways under 390 px (Decision 9).
12. Every season shows under "By season", and the pie charts' percent goes (Decisions 8 and 9).
13. The old address redirects with a temporary status (Decision 12).

## Risks / Trade-offs

- [Rows add up to more than the overall count, and a former member's objekts count only overall] → the spec says so. The page does not explain it.
- [The percent of a member drops by 0.1 for some, from rounding down] → accepted; 100% then means complete.
- [Up to 54 Tab stops in an open table] → pressing the row again closes it, and headers give screen readers table navigation. See Decision 10.
- [Someone used the pie charts for their look] → the counts stay, on the rows and in "By season".
- [A cell of 54 Double objekts opens many cards at once] → as a class row does today.
- [`-mx-5` breaks when the page padding changes] → the profile tabs already rely on the same value.
- [ko and ja strings are not checked by a native reader] → listed in tasks.md under the follow-up.

## Migration Plan

A web deploy. No migration, no worker or API change. Rolling back the web brings both tabs back; links with `open` and `cell` then open Progress without them.

## After the deploy

- Open an old `/stats` link with a member and a season filter, signed out: it lands on Progress with that member's table open.
- On one large profile, compare the overall objekts held with "objekts owned" in the header, with no filter.
- Sentry shows nothing new from `/@{$nickname}/progress` after a day.
