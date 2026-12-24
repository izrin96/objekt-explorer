# Design

## Context

See proposal.md for the motivation and specs/web-trade-offers/spec.md for the behaviour.

- `mineCandidates` (`packages/api/src/services/offer/picker/mine.ts`) works out `keptSlugs`, the collections the switch keeps, from three sources: `wantListOf(slug)` for a post's want list, `closedWantSlugsOf` for the closed posts, and `wantSlugsOf` for every want list on Trade. Only `wantListOf` reads `rule_id`, and only for the want counts.
- `ownedGroupPage` (`shared.ts`) pages the sender's holdings by whole collections, with a window sum over the sort order and a cursor holding the last collection's position. `list.addCandidates` uses the same function and the same cursor schema.
- On the first page the server also returns `suggested`, the sender's have and sale list entries among the kept collections. `PickerGrid` (`apps/web/src/features/offers/offer-picker-grids.tsx`) draws `suggested` and `items` as two sections. `VirtualCardGrid` takes any number of sections and skips an empty one with its title.

## Goals / Non-Goals

**Goals:**

- The order comes from the server, so it holds across pages.
- With no grouping, the query, the answer and the screen are what they are today.

**Non-Goals:**

- No new component, and no change to `CandidateGrid`, `CandidateTile` or `VirtualCardGrid`.
- `giveNarrowing` and the server's checks on a sent offer stay as they are.

## Decisions

### 1. One pure function decides the grouping

`wantGroups(kept, byHand)` goes in `packages/api/src/lib/offer-rules.ts`, beside `giveNarrowing`. It takes the kept collections and the set held by hand on the lists the switch keeps to. It returns `{ byHand, byRule }`, or null when either would be empty. Null means not grouped.

It depends on the want lists alone, not on what the sender holds, so a filter never switches the layout. The alternative was to group only when the sender holds something by name. Then picking a member could bring back "From your have lists" with other contents.

`mineCandidates` calls it only for a grid read: `matchOnly` on, no `objektIds` and no `copiesOf`. The reads behind "Not on their Want" and a counter's asks are untouched.

### 2. The want reads say which collections are held by hand

`closedWantSlugsOf` and `wantSlugsOf` select distinct collections. For You give one grouped read, `partnerWantsOf`, takes their place and returns `{ slug, byHand }`, with `bool_or(rule_id IS NULL)` per collection. You get's picker keeps `wantSlugsOf`, which loses the parameter only You give used. With a named want list, `byHand` comes from the entries `wantListOf` already returns, never from the partner's other lists.

### 3. The group is the first sort key

`ownedGroupPage` gains an optional `first: readonly string[]`, the collections held by hand. With it, the window order, the final order and the cursor test all start with "not in `first`", then follow the chosen sort. The array is one bound parameter. Without it, the SQL is unchanged, which keeps `list.addCandidates` as it is.

Two alternatives were set aside:

- Paging the by-hand group to its end and then starting a second query for the rules. A sender who holds two named wants would get a first page of two tiles, then wait for another request.
- Ordering in the browser. The groups would be wrong until every page had loaded.

### 4. The cursor carries its group

Both kinds of picker cursor gain an optional `byRule: boolean`, set on every cursor of a grouped read. `receivedAtCursorSchema` is also the public objekt cursor (`schemas/objekts.ts`), so the field goes on a copy used only in `candidateCursorSchema`.

The rule for the next page: after a by-hand cursor come the rest of the by-hand group and the whole rule group. After a rule cursor comes the rest of the rule group. This SQL goes in `lib/picker-sort-sql.ts`, where `collectionNoAfter` already has rendering tests.

A cursor without `byRule` comes from a page read before the deploy, or before the partner added a rule. `ownedGroupPage` then ignores `first` and keeps paging without groups, so no caller has to check. Reading it as a by-hand cursor would send some collections twice, and `groupItems` does not drop repeated copies.

### 5. The answer names the rule matches

`CandidatesPage` gains an optional `byRule: string[]`, the collections on this page wanted only through a rule. It is absent when the read is not grouped, and empty on a grouped page without any. Like `tags` and `wantCounts`, it is keyed by collection, so items don't change.

`suggested` is narrowed to the by-hand group before it is cut to one page. Otherwise 200 rule matches on a have list could push the named wants out of it.

### 6. The sections come from one pure function

`pickerSections` in `apps/web/src/features/offers/picker-view.ts` takes the pages' items, `suggested`, the merged `byRule` and the titles, and returns the sections. Grouped, they are "From your have lists", "Wanted by name" and "Wanted through a rule". Not grouped, they are today's two. The search runs on each section, as now.

"Wanted by name" shows its heading even with nothing above it and before any rule match has loaded, so no heading appears late and moves the tiles.

| Message | en | ko | ja |
| --- | --- | --- | --- |
| `offer_picker_by_name` | Wanted by name | 상대가 직접 고른 오브젝트 | 相手が直接選んだObjekt |
| `offer_picker_by_rule` | Wanted through a rule | 상대의 규칙에 맞는 오브젝트 | 相手のルールに合うObjekt |

## Risks / Trade-offs

- [The switch starts on, so this read runs on most openings, and a large want list expands to thousands of rule entries.] → Time the first page before and after, read-only on production, for a heavy holder and the partner with the most want entries. The last measurement (2026-12-22) was 1.5 s for that pair. Stop and report before a deploy if it is clearly slower.
- [In a grouped picker, rule matches on the sender's own have lists lose their place at the top.] → Choosing that list under List shows only its objekts, still grouped.
- [The partner edits the want list while the sender scrolls.] → The next pages follow the new list, so a collection may be missed or come twice until the picker reads again. This can happen today too. If the edit leaves only one kind, the later pages carry no `byRule`, and their rule matches show under "Wanted by name" until then.
- [`ownedGroupPage` also serves the composer's Add objekts.] → `first` is optional, and a rendering test pins the order without it.

## Migration Plan

One web deploy, which carries the API. There is no migration. A tab open across the deploy ignores `byRule` and shows the new order under today's headings, and one mid-scroll keeps its old order (Decision 4). To roll back, revert the commit: the old schema drops the cursor's extra field.
