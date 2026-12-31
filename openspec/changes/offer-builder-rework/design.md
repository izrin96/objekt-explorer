# Design

## Context

The builder is one page with two sides, each filled through a picker in a side sheet. What it does today, from the code and from the audit of 2026-12-31:

- A first 1 for 1 offer on a phone takes 8 presses.
- Lists on Trade are small: 123 lists of 40 people, 16 tiles in the middle, 17 lists over 100, 11 over 200, the largest 2,133 entries (2.2 s to read). A sender can hold thousands.
- "Only what they want" starts on and left You give's picker empty on 19 of about 28 posts.
- Three bugs: "Filters 1" with no filter set, silence for a screen reader when picks change, focus lost after a refusal.

The owner settled the direction on 2027-01-01: You get first; the ratio in words from the sender's view; both lists in the page; Your offer on the left on wide screens and one press away on phones; what they want first in You give; the post's name and text at the top.

Two limits of this plan. Nothing was timed: production is off limits here, and a local server reads the indexer from production, so costs are read from the code (Decision 2). No screen of the new layout was run; what needs a real browser is a task.

## Goals / Non-Goals

**Goals:** a first 1 for 1 on a phone in 4 presses; both lists usable with 2,133 entries and with 5,000 own objekts; the same offer as today sent to the server; a first group that could go live alone.

**Non-Goals:** what may be sent or is refused; the order of Have and Want on a post; a "What I want first" part in You get; the post's own name on a sent card; search on the server; keeping a draft after leaving.

## Decisions

### 1. One page scroll, two virtual lists

The whole page scrolls at every width. From `lg` up both lists stand side by side in it, each drawn with virtua's `WindowVirtualizer`, as the index, profile and Trade grids are.

Turned down: panes that scroll by themselves. The wheel gets caught in whichever pane is under the pointer, a low window leaves three rows in each, and it would be a second technique beside the site's window grids. `ObjektVirtualGrid` does not fit either: it draws `FilterSearch` groups, not candidate tiles. A new `PageCardGrid` in `virtual-card-grid.tsx` shares `cardRows`, `CardRow` and `loadAhead` with the two grids there.

- **What stays in view**: from `lg`, the left column and each picker's heading, search field and Filters button; below, the tabs with the open list's search row, under the site's header, and the bar at the foot. The controls that Filters opens scroll away with the page.
- **A tab changes**: both lists stay mounted and the other is hidden in CSS, as the trade page does; virtua skips an element with no `offsetParent`. Each tab keeps its own `scrollY`, put back in a layout effect. Focus stays on the tab.
- **A filter, search, Sort, List or Offer on changes**: when the list's start is above the window, the page goes to it. Focus stays where it is.
- **A pick is removed**: from a tile, nothing moves. From Your offer, focus goes to the card in its place, else the one before, else the side's heading.
- **Focus under fixed parts**: `scroll-padding` at the top for the header and sticky row, at the foot for the bar.

Known cost: below the end of a short list its column is empty while the long one goes on. The sticky row above it stays, so its search and count are still there.

### 2. When each side loads, and what it costs

Counted from the code: queries in each service, and when the hooks call them.

| | Today | After |
| --- | --- | --- |
| Opening | one whole read of what the post offers (`theirs`, about 19 queries) for matches and prices | the same |
| You get's list | a paged read for its first page, each further page and each filter; every one resolves the whole list again | none: drawn from the whole read already in the browser |
| "Only what I want" on | the paged read | the same, since version matching and near tags live on the server |
| You give's list, `lg` up | one `mine` read (12 to 16 queries) once Add is pressed | one or two `mine` reads on every opening |
| You give's list, phone | the same | one or two, once its tab is first shown |

So a finished offer costs the server the same or less, and an offer opened and left on a wide screen costs up to two `mine` reads more. `mine` waits for the partner's posts, since it needs the post's want list. The rate limit (`offer-picker`, 120 calls in 60 s) stays: an opening uses a handful.

Search loads every page of the side, 200 copies at a time, one after another, as it does today with the switch off. A holder of 4,000 is 20 calls for one search. That stays under the limit, but several in a minute reach it, so the client waits for the typing to rest and drops a search that is replaced. Search on the server is the way out if it hurts; it is a Non-goal.

You get drawn in the browser needs one thing the whole read lacks: when a collection stands on two lists, the read orders it by the first. An optional `listOrder` field on the lists' response settles it for "List order". Without it the order falls back to what the read gives.

### 3. What they want first in You give

The list is two of today's paged reads, one after the other: `matchOnly: true` with the post's want list, then `matchOnly: false`, leaving out by objekt id what the first showed. No server change. The second read starts when the first has no more pages.

This replaces "Only what they want": the reason to turn it off, reaching the rest, is now a scroll. On a closed post the second read is not made.

Headings: "They want", or "Wanted by name" and "Wanted through a rule" when both exist, then "From your have lists", then "Everything else you hold". No counts beside them: the server returns no totals, and counting would mean reading everything.

### 4. Your offer, and the page at each width

- **From `lg` (1024 px)**: a column at the start edge holds the title, Offer on, the ratio, the post's text, and Your offer. Its picks scroll inside it when the window is low; Send never leaves the screen.
- **Below `lg`**: head, tabs, one list, and a bar with the hint, the Your offer button and the main button. Your offer opens as a bottom sheet with Send at its foot. 768 to 1023 px uses this too: two lists and a column would leave three tiles a side.
- **One set of state**, in the form. `useMediaQuery` decides whether the same component is drawn in the column or in the sheet, so nothing is lost when a window is resized or a tablet turned.
- **Reading order**: head, pickers, Your offer, though the column stands beside the lists, as the details do today. "Skip to your offer" stands before each list, since a list of 2,133 tiles would otherwise stand between a keyboard and Send.

**The main button of the bar** reads "Choose what you give" while the You get tab is pressed, You give can be used and holds nothing, and Send can't be pressed. It opens the You give tab and puts focus on that tab. In every other case it is Send.

Two things could then turn into a Send that works under a finger: a second press after "Choose what you give" while a check finishes, and a press meant for "Choose what you give" just after a tile was picked on a post with no ratio. So the two are separate elements, never one button with two labels: a press that starts on one can't end on the other. And when Send takes the other's place, `heldSend` (`builder/bar-button.ts`, pure, tested) keeps it off for one second. A press in that second does nothing and starts the second again, so tapping on never sends. Held is `aria-disabled` with the off look, so focus is not lost; if focus was on the button that went, it goes to the tab. Send in Your offer and from `lg` up never takes another button's place and is not held.

Picks show as today's cards, four a row, not the 46 px pictures of the mock: a card must hold the serial and the reason it can't be sent. More than 8 fold behind "Show all {count} of {side}", with every blocked or warned card always shown.

**Removing, and what replaces Cancel.** Pressing a picked tile takes it out. A pick with no tile (filtered away, traded since, from a counter) is taken out in Your offer, which always holds every pick. `Clear` with `Undo` takes a side out or puts it back. Nothing replaces Cancel for a whole session in a picker: there is no session any more. The page's own Cancel stays beside Send from `lg`; on phones Back does the same.

### 5. Every control of today's pickers

| Control | Fate | At 390 px |
| --- | --- | --- |
| Search | kept, one for each side | in the sticky row under the tabs |
| Artist, member, season, class, number, online | kept | behind Filters |
| Filters button | kept, now at every width | right of Search, with the count of what is set |
| List | You give: kept. You get: none while a post is chosen, all their lists otherwise | behind Filters |
| Only what they want | dropped for the first part of You give | none |
| Only what I want | kept, off | behind Filters |
| Sort | kept, not counted | behind Filters |
| Hide not transferable | kept, counted | behind Filters |
| Only extras (new) | You give only, off at each opening of the page, counted | behind Filters |
| Remembered view (Sort and Hide) | kept, and applies to both lists at once | none |
| Reset | kept | behind Filters |
| Sets | kept above the tiles of You get | first rows of the list |
| Serial dialog | kept; confirming sets the picks at once | whole screen, as today |
| Any serial with a count | kept, in the dialog and as a stepper on the pick's card | dialog and Your offer |
| 200 a side | kept; tiles go off when full, with the reason | a line above the list, only when full |
| Count, Cancel, Done | dropped; the tab counts | none |

`PickerFilterBar` folds below `sm` only, so it gets a `folded` prop. The serial dialog returns focus to a tile it finds inside the sheet; that search is scoped to the side's list instead.

### 6. Case by case

| Case | What happens |
| --- | --- |
| No ratio | no ratio line; "You give nothing yet." while You give is empty; Send on |
| A ratio | said under Offer on; the line above Send when too few |
| An objekt's own ratio, a set | chips and set tiles as today; they count in the sum, not in the line under Offer on |
| Sell post | prices on tiles; money before the note; You give shows if the post takes objekts |
| Buy post | You give alone, full width; the line at the top says why |
| Closed post | You give ends after "They want"; with no want list it has no picker |
| Offer on changed later | picks stay, those not on the post are marked; both lists and the text follow |
| No post chosen (a counter) | You get lists all their lists, with List; no ratio line, no text |
| Nothing on Trade | You give alone, with today's line at the top |
| Matches added on opening | picked in both lists; the line with Remove matches stands above the lists, above the tabs on phones |
| Counter, fix | open on Your offer on phones, with "Change what you get" and "Change what you give" |
| Blocked picks | outlined in Your offer; the line above Send has a button that shows them |
| Server refusal | the reason beside Send at every width, the objekts outlined, focus back on Send |
| Partner's open offer | its line stands in the head on phones and beside Send from `lg`; read on opening only, as today, so one that arrives meanwhile is told by the server's refusal |
| Leaving with picks | today's question |
| Make offer in the Market | a purchase opens on You get; otherwise on You give, since You get holds the objekt |

### 7. One sum

The line above Send wins, because it says what to do. The line under You get ("These for 6 of yours. You give 4.") hides while it shows, and returns when the offer is enough. "Any 3 for 1 of yours." under You get goes: the head says the ratio.

With You give empty on a post with no ratio, the page says "You give nothing yet." above Send. Send keeps its label and stays on.

### 8. The post's name and text

The name is `trade_post.name` (60 characters at most). The text is `lists.description` (5,000 at most, plain text) of the lead list, then of the paired want list when it differs, joined by an empty line. This is what the post shows on Trade, normalised with `normalizeUserText` in the same way. The join is the builder's own (`postText`): the Trade feed shows each side's text under that side with its role, so it has no joined text to share.

`PartnerPost` gets `name?` and `text?`, read by the query `postChoices` runs today. No migration.

- **Hidden, blocked, moderated**: a post off Trade is not among the choices at all. `offerCandidates` refuses a blocked pair and a person who can't trade before it reads any post. There is no per-text moderation state in the database: staff act on the person or the post. So the builder can show only what Trade shows the same viewer.
- **Languages**: shown as written, `dir="auto"`, not translated.
- **Links**: plain text, as on the post. A link beside Send would be a gift to a scam.
- **Length**: one line, then More opens it in place. 5,000 characters open to a tall block, which the reader asked for.
- **Older tab or server**: both fields are optional. An old tab ignores them; a new page on an old server shows the list's name and no text.

A sent offer's card still names the list. Showing the post's name there is a possible follow-up.

### 9. The three bugs, all fixed in the first group

- **"Filters 1"**: `sourceActive` in the grid counts the post under Offer on as a filter. It counts only a List the sender chose.
- **Nothing announced**: one `role="status"` that is always in the page, empty at opening, written one second after the last change (`live-text.ts`).
- **Focus after a refusal**: `Button loading` sets `disabled`, which drops focus to the body. `useSendOffer` puts it back on Send when it can be pressed again and focus is still on the body.

### 10. What the swap costs the person who receives an offer

On their own post Have stands first, and today You give, which is their Have, stands first on the card. After the swap the card opens with what they get, so the sides are crossed against their post. Someone who accepts by position could read it the wrong way.

What helps before Accept: the labels and counts on both sides; a small mark on each label, in for You get and out for You give; the line "Your post: these for 6 of theirs."; today's question before Accept when they get nothing back or give far more than they get, which stays as it is; and the changelog. An ordinary Accept still asks nothing, so the labels carry most of the weight. Owner's decision, so not reopened here. Turned down: showing the recipient the old order, since the same card would read differently for its two readers.

### 11. Words

Discord format, CSV and the changelog stay English.

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Under Offer on, 1 for T | Give at least {get} for each 1 you get | 받는 것 1개당 {get}개 이상 주는 조건입니다 | 受け取る1点につき、{get}点以上を渡す条件です |
| Under Offer on, G for T | Give at least {get} for any {give} you get | 받는 것 {give}개당 {get}개 이상 주는 조건입니다 | 受け取る{give}点につき、{get}点以上を渡す条件です |
| On the post (`ratio_post`, now on screen) | Any {give} for {get} of yours (unchanged) | 아무거나 {give}개당 회원님 것 {get}개 | どれでも{give}点につき、そちらの{get}点 |
| Above Send, nothing given | You give nothing yet. | 아직 주는 것이 없습니다. | まだ渡すものがありません。 |
| Read out | You get {get}, you give {give}. | 받는 것 {get}개, 주는 것 {give}개입니다. | 受け取る{get}点、渡す{give}点です。 |
| The post's text | More / Less | 더보기 / 접기 | もっと見る / 閉じる |
| Heading, bar, sheet (`offer_card_yours`) | Your offer | 내 제안 | あなたのオファー |
| You give, first part | They want | 상대가 원하는 오브젝트 | 相手が希望するObjekt |
| You give, last part | Everything else you hold | 그 밖의 내 오브젝트 | そのほかの自分のObjekt |
| Your offer, on phones | Change what you get | 받는 것 변경 | 受け取るものを変更 |
| | Change what you give | 주는 것 변경 | 渡すものを変更 |
| Bar, You get tab, nothing given | Choose what you give | 주는 것 선택 | 渡すものを選択 |
| Before a list | Skip to your offer | 내 제안으로 건너뛰기 | あなたのオファーへスキップ |

Two texts keep their words and gain a button inside them, so the messages carry markup:

- `offer_below_ratio_hint`: "They ask for {asked} of yours. Add {missing} more, or {#pay}pay a top-up{/pay}." / "상대의 조건은 내 것 {asked}개입니다. {missing}개를 더 추가하거나 {#pay}추가 금액을 내{/pay} 주세요." / "相手の条件は、あなたの{asked}点です。あと{missing}点を追加するか、{#pay}上乗せを支払って{/pay}ください。"
- `offer_builder_blocked_hint`: "{#show}Remove the objekts{/show} that can't be offered." / "제안할 수 없는 {#show}오브젝트를 빼{/show} 주세요." / "オファーできない{#show}Objektを外して{/show}ください。"

What a ratio reads, badge and words on the post, then under Offer on:

| Post | On the post | In the builder |
| --- | --- | --- |
| any 1 for 2 | 1:2 Any 1 for 2 of yours | Give at least 2 for each 1 you get |
| any 2 for 1 | 2:1 Any 2 for 1 of yours | Give at least 1 for any 2 you get |
| any 1 for 1 | 1:1 Any 1 for 1 of yours | Give at least 1 for each 1 you get |

**Texts that go.** First group: `offer_builder_description` (also in `offer-pending.tsx`), `offer_ask_any`, `offer_rule_one_post`. Second group: `offer_add_mine`, `offer_add_theirs`, `offer_add_theirs_pending`, `offer_add_from_post`, `offer_picker_mine_desc`, `offer_picker_theirs_desc`, `offer_picker_done`, `offer_picker_count`, `offer_picker_only_they_want`, `offer_picker_all_mine`. Each only when nothing else uses it.

### 12. Release: one change, two groups in order

One change, one branch and one merge (settled by the owner, 2027-01-01). Tasks 1 to 5 are finished and committed before group 6 starts. They need none of the new layout: order, ratio words, name and text, one sum, bugs. So the last commit of group 5 could still be deployed alone, with today's Add buttons and picker sheets, if the lists in the page have to wait. The changelog entry would then need its own words for that part.

### 13. Pure modules and tests

New modules in `builder/`, each with a test file and no React:

- `pick-actions.ts`: press a tile, set a count, set a serial group, press a set, clear and undo. It takes over what Done did: loose copies of an added set, `replaces`, kept sets, and what has been seen.
- `their-list.ts`: You get's tiles from the whole read, with filters, Sort and Hide.
- `lists-view.ts`: which sides are usable, the tab to open on, the parts and headings of You give.
- `live-text.ts`: what is read out after a change.
- `bar-button.ts`: which main button the bar shows, and whether Send is held.

Must pass unchanged: `post-choice`, `post-items`, `matches`, `money`, `give-chips`, `fix-text`, `set-picks`, `set-view`, `quantity`, `copy-groups`, `candidate-match`, `near-picks`, `kept`, `refusal`, `counter-request`, `fix-request`, and in `packages/api` `offer-ask` and the picker tests. `draft.test.ts` passes but for the wording of two hints. Changed: `ask-text`, `picker-view`, `get-source`.

### 14. What goes, what stays

Go: `offer-picker.tsx` (275 lines) and `offer-picker-grids.tsx` (317). `addLabel` and `pickerDescription` in `get-source.ts` with their tests. The Add buttons and the sheet state in `form.tsx`.

Stay, and are reused as they are: `candidate-grid.tsx`, `candidate-tile.tsx`, `set-tile.tsx`, `serial-dialog.tsx`, `copy-groups.ts`, `set-picks.ts`, `quantity.ts`, `picker-selection.ts`, `picker-view.ts`, `near-picks.ts`, `PickerFilterBar`, and the server's paged read of their lists. `VirtualCardGrid` and `PanelCardGrid` stay for chat and the composer.

New: the two list components, `your-offer.tsx`, the bar, `PageCardGrid`, `side-tabs.tsx` (taken out of `trade-exchange.tsx`, which then uses it), and the four modules above.

### 15. Only extras

Moved here from `picker-own-filters`, where it was step 3: its switch would have gone into the sheet this change deletes. It is built once, in the new You give list and in the composer's Add objekts sheet. The product answers stand as they were settled there:

- An extra is a collection held two or more times, transferable, over all linked profiles, Original and RS together. A copy counts until it leaves the wallet, also on a list, in an offer or in a trade.
- It chooses collections and never holds a copy back: a tile stands for the same copies as without it, and Select all takes them all. No words under the switch; the empty list explains it.
- Picks and ticks it leaves out stay. What the builder adds by itself does not follow it.
- It wins over every other reason for an empty list: "No extras to show" with Turn off.
- It is not remembered. Left on from last week it would hide the one copy the partner wants. In the builder that now means off at each opening of the page, since the list is always there; in the composer, at each opening of the sheet.
- No switch without a linked profile, for a list bound to none, on a want side, or in You get.

**On the server.** `isExtra(addresses)` in `services/offer/picker/shared.ts` is one condition on the collection:

```sql
objekt.collection_id IN (
  SELECT x.collection_id FROM objekt x
  WHERE x.owner IN (<all linked addresses>) AND x.transferable
  GROUP BY x.collection_id HAVING count(*) >= 2)
```

`ownedGroupPage` gains `groupsWhere`, applied in its first CTE `g` only. `g` decides which collections exist, so pages, cursors and `more` stay right. A `HAVING` on `g` would count only what the picker shows (one profile, one list, one version), which is not the count wanted. `addCandidates` and `mineCandidates` pass it when `extrasOnly` is set; `mineCandidates` also adds it to `narrow`, which "From your have lists" is read through. `objektIds` and `copiesOf` reads and `theirs` ignore it. The input is `extrasOnly?: boolean` on `addCandidatesInputSchema` and `pickerNarrowingSchema`; an old server drops it and shows everything. No index is added.

Turned down: reading the ids of the extras first and passing them as an array. It is a round trip and an array of thousands for the largest holders. It stays the fallback if the planner treats the subquery badly.

**In the web.** `PickerView` gains `onlyExtras`, state of the open list and not of `useSettings`; `emptyReason` gains `extras`, checked first.

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `offer_picker_only_extras` | Only extras | 중복만 | 重複のみ |
| `offer_picker_none_extra` | No extras to show | 표시할 중복이 없습니다 | 表示できる重複はありません |
| `offer_picker_none_extra_hint` | An extra is a collection you hold two or more times, over all your linked profiles, not counting copies that can't be transferred. | 연결된 모든 프로필을 합쳐 2개 이상 보유한 컬렉션만 표시합니다. 전송할 수 없는 것은 세지 않습니다. | 連携中のすべてのプロフィールを合わせて2枚以上所持しているコレクションだけを表示します。送付できないものは数えません。 |

### 16. What the mock does not answer, or answers otherwise

| Point | Chosen |
| --- | --- |
| Its text says the page scrolls, its styles scroll each pane | the page |
| Its You get tab ends in "Choose what you give", with nothing on when Send comes back | kept while You give is empty and Send can't be pressed; else Send, held for a second when it takes that place (Decision 4) |
| Counts beside "They want" and the rest | none (Decision 3) |
| 46 px pictures of picks | today's cards |
| A pick with no tile, a counter, a fix, Clear, a side that can't be used | Decisions 4 and 6 |
| Filters at each width | behind one button (Decision 5) |
| 768 to 1023 px, a low window, 320 px | phone layout, column scrolls, no sideways scroll |
| Loading, empty and failed lists | placeholders, a reason, try again, each side on its own |
| Two lists with different texts | both, the lead list's first |

## Risks / Trade-offs

- [A press on a tile now changes the offer at once] → pressing again undoes it, the count sits on the tab, and Clear has Undo.
- [Two window lists in one page jump while images or parts load] → rows have a fixed ratio, as in the site's other grids; tried with 2,133 entries before the merge (task 10.1).
- [iOS Safari moves the bar with its toolbar or the keyboard] → the trade page's bottom bar is reused; checked on a phone by the owner.
- [More `mine` reads from people who only look] → only from `lg`, only after the posts are read; watched after the deploy, and the read can wait for the first pointer or key in the list if it shows.
- [The planner misjudges the extras subquery for a very large holder] → timed after the deploy, with the array of ids as the fallback.
- [Someone reads "Only extras" as "keeps one for me"] → it never holds a copy back; a line in the serial dialog is the next step if it turns up in feedback.
- [Regular users read the card the wrong way after the swap] → Decision 10, and the changelog on the day.
- [Words beside the badge make Trade rows wrap in Korean or Japanese] → shorter strings, and a check at 390 px in three languages.

## Migration Plan

No migration, no new setting, no worker deploy.

1. Merge the branch and deploy the web once. The API and the web ship together; every new field and input is optional.
2. If only the first group should go live, deploy its last commit instead, and the rest later.
3. Rollback: deploy the previous web. Nothing stored changes, and offers sent meanwhile are ordinary offers.

`picker-own-filters` can be archived before or after: no requirement is changed by both.

## After the deploy

- On production, signed in and only looking: one post with a ratio and one without, with name, text, ratio line and the order of the sides.
- With the owner's word for that reading, time `mine` and `theirs` for the largest list and for a holder of thousands, and compare the calls on `offer-picker` with the week before.
- With the same word, time `list.addCandidates` and `offer.candidates` (`mine`), first page and a later page, Only extras off and on, three rounds each, with `EXPLAIN (ANALYZE)` of the slowest: for the largest holder with one profile, the person whose linked profiles hold the most together, the one with the most different collections, and an ordinary trader. Over 1.5 times the time with the switch off, use the array of ids (Decision 15).
- With VoiceOver on, one pick in the builder is read once.
- The owner tries one offer on an iPhone and one on Android, up to Send.
