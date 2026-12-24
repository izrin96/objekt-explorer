# Tasks

Every task ends with lint, typecheck and build passing for the package it touches.

## 1. API: group and page

- [x] 1.1 Add the pure `wantGroups(kept, byHand)` to `packages/api/src/lib/offer-rules.ts` (design Decision 1). Verify with cases in `offer-rules.test.ts`: both kinds, by hand only, rules only, a collection held both ways, and a by-hand collection that is not kept.
- [x] 1.2 In `schemas/common/cursor.ts`, let both picker cursors carry an optional `byRule`, without changing `receivedAtCursorSchema` (Decision 4). Verify in `cursor.test.ts` that each kind parses with and without it, and that the public objekt cursor still drops it.
- [x] 1.3 In `lib/picker-sort-sql.ts`, add the group as the first sort key and the matching "after the cursor" test, for both sorts (Decisions 3 and 4). Verify with rendering tests in `picker-sort-sql.test.ts`: a by-hand cursor, a rule cursor, and the SQL without a group unchanged.
- [x] 1.4 Give `ownedGroupPage` the optional `first`, and return `byRule` on the cursors of a grouped read. Verify against the local database that paging a grouped read to its end returns each collection once, by-hand first, under both sorts, and the same copies as the ungrouped read. Verify that `list.addCandidates` returns the same first two pages as before.
  - Done 2026-12-24 with a script that reads the old and the new code side by side, read-only. A holder of about 7,200 matching copies on `prodcopy`, then, on the final code, a holder of 393 on a throwaway clone: five grouped cases under both sorts, walked to the last page. Each had the same copies, each collection once, by hand first, and each group in its old order. `list.addCandidates` returned the same first two pages.
- [x] 1.5 In `mine.ts` and `shared.ts`, read which collections are held by hand (Decision 2), group grid reads only, narrow `suggested` to the by-hand group, page without groups after a cursor that has no `byRule`, and return `byRule`. Verify against the local database for a post's want list, for closed posts, and for no post, and that a read with `objektIds` or `copiesOf` answers as before.
  - Done 2026-12-24 in the same runs: a post's want list, closed posts, every want list, one of the sender's lists under List, and a filter with Hide not transferable. Rules only, by hand only, the switch off, `objektIds` and `copiesOf` answered exactly as before. A cursor from before the change kept the old order.
- [x] 1.6 In `packages/api/docs/offers.md`, Where a get item comes from, or a new section beside it for You give, record that a grouped cursor carries `byRule` and that one without it pages ungrouped. In `docs/lists.md`, add to the `ownedGroupPage` line that `first` is You give's alone. Verify by reading.

## 2. Web: sections

- [x] 2.1 Add `offer_picker_by_name` and `offer_picker_by_rule` to `apps/web/messages/en.json`, `ko.json` and `ja.json` (design Decision 6), and run `bun run paraglide:compile`. Verify that the three files hold both keys and typecheck passes.
- [x] 2.2 Add the pure `pickerSections` to `features/offers/picker-view.ts` and draw `PickerGrid` from it. Verify with cases in `picker-view.test.ts`: grouped with and without `suggested`, nothing held by name, a grouped first page with no rule match yet, not grouped, and a search that empties one group.

## 3. Checks

- [x] 3.1 Run `bun run check` from the root. It passes.
  - Passed 2026-12-24 on the final code, 27 of 27 tasks. The web build passes too.
- [x] 3.2 With the owner's approval for the local test rows, cover every scenario of the delta on the local dev server and the local database, with `browser-use` in a tab of its own. Include 390 px, and You get's picker and the composer's Add objekts unchanged. Record each result under this task.
  - Done 2026-12-24 on the worktree's dev server and a throwaway clone of `prodcopy` (approved by the owner, dropped after), signed in as Local Test 1 with a linked holder of 349 First class tripleS collections.
  - Named wants above a rule: "Wanted by name" 2, "Wanted through a rule" 348, no collection in both, after scrolling to the end. By hand and through a rule shows by name only. By hand on another post's want list shows under the rule group.
  - "From your have lists" held the 1 collection by hand and none of the 80 rule matches. With none by hand on the have list, no such heading. With nothing held by name, only "Wanted through a rule".
  - Rules only: "From your have lists" 80, then "All your objekts". By hand only: no group heading. Switch off: "From your have lists" 81, then "All your objekts".
  - Closed post: the switch is on and locked, and a rule match picked there has no "Not on their Want" and leaves Send enabled. Nothing was sent.
  - Counter on no post: with a closed post it keeps to that post's want list. With every post open it keeps to all of them, and a collection by hand on "wishlist" shows by name.
  - Search, Member, List and Hide not transferable narrow both groups. "Collection No." sorts each group on its own.
  - 390 px: all three headings, "Filters 1", no sideways scroll. You get with "Only what I want" on, and the composer's Add objekts, show no group heading.
- [x] 3.3 With the owner's go-ahead, time You give's first page read-only on production, before and after, with the switch on. Use a heavy holder with the partner who has the most want entries, and with three typical partners. Check first that both databases report `default_transaction_read_only` as on and that Redis is local. Record the numbers here. If it is clearly slower, stop and report before any deploy.
  - Done 2026-12-24, read-only on production (checked as `on` for both databases, 30 s limit, Redis local), from a laptop over Tailscale. Sender: a holder with about 7,200 matching copies. Medians of 4, before and after in turn.
  - Partner with the most want entries (24,228): 2,056 ms before, 1,740 ms after. A 13 by hand and 10,170 rule list: 2,922 and 2,228. A 155 and 3,790 list: 2,474 and 2,274, then 1,747 and 2,069 in a second run. Three typical partners: 199 and 199, 1,562 and 1,431, 204 and 199.
  - Verdict: no clear difference. The runs of one version vary more than the two versions differ, so none of this is a speedup either. In two of the typical cases the sender held nothing wanted, so they timed an empty page.

## 4. Docs

- [x] 4.1 In `design/backlog.md`, mark "Rule matches swamp" as built by this change and add a reply for the reporter. Check `packages/api/AGENTS.md` and `apps/web/AGENTS.md`, update either if its conventions, traps or doc table changed, and state the result here. Verify by reading.
  - Done 2026-12-24. `packages/api/AGENTS.md` changes: its `docs/offers.md` row lists the new "Offer give picker" section. `apps/web/AGENTS.md` does not change.

## Workflow follow-up

- Deployed 2026-12-24 at 08:01 UTC from `52c32a11` (web only). Both containers run the image CI built from that push, with no restart, and it holds the new headings.
- Checked on production, signed in as the owner, look only. Post 1002151 (open): "From your have lists" 1, "Wanted by name" 11, "Wanted through a rule" 33. Post 1004203 (closed): "Wanted by name" 2, "Wanted through a rule" 10. Both match a read-only count of the same want lists against the owner's holdings, and no collection was in both groups. Nothing was picked or sent.
