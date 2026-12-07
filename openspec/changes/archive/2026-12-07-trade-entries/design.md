# Design

## Context

A Trade post is a `trade_post` row naming a lead list and at most one want list (`packages/db/src/schema.ts:261-298`). Every Trade read reaches a side's objekts and settings through that list: its `list_entries` (`schema.ts:173-209`), its type, profile, currency, `hide_serial`, description, `ratio`, `remove_on_receive` and `updated_at` (`schema.ts:79-132`), and its rules (`list_rule`, `schema.ts:134-171`). Making a post means picking or creating a list per side in the composer.

Owner decisions:

- **2026-11-24:** "ship trade_entries, I mean no longer use list_entries to store the list of objekts for a trade post, and the user is able to copy from a list. Hold the rework first; the reason is to ship stuff asap and less breaking."
- **2026-11-25:** "drop creating a list in create post, also no need to name the post, simply auto generate like #P-001 etc."
- **2026-11-25:** hidden post-only lists only; the `trade_entries` mirror is parked until `trade-rework` resumes. The visible win is a post made without a list and named by a label. Moving objekts into `trade_entries` shows users nothing, costs four more deploys with production timing gates on the reads behind the 2026-11-21 outage (`packages/api/docs/trade.md`, Can swap), makes its triggers permanent, and the rework needs another row shape (lots, sets, modes) anyway. New posts' objekts stay in `list_entries`, on post-only lists. "Parked" below records what was built.
- **2026-11-28:** Trade v2 (one cutover on new tables, branch `trade-v2`, unfinished) is on hold and may not continue. Work moves to main: Trade changes ship one by one from there, so each deploy and migration stays small. This change is the first step: posts stop depending on lists. The `trade-v2` branch stays as a reference for its decisions and UI.
- **2026-11-29:** the order after this change: `whole-post-ratio` (closes the backlog item "Trade or sell objekts only as a set"), then a post page addressed by its `#P-` number, then multiple Want (likely 1 to 3 Want options, joined by "or"; the claimer fills one). Multiple Want on post-only lists would add a list per option, so that change is where a post starts owning its rows. `post-offer-rules` is not placed yet; it and `whole-post-ratio` both touch "Only offers with what I want", so whichever ships second adjusts.
- **2026-12-02:** `post-offer-rules` ships next, before `whole-post-ratio`, which reads its `open_to_offers` column; it also answers the "Trade only within the same set" report.
- **2026-11-29:** answers to Open Questions 1, 2, 4 and 5; 6 and 7 taken as recommended (Open Questions). Deploy B is specced from them (decision 6) and builds none of the three later changes; decision 6 (Later changes) says how it keeps each one open.

Production, read-only on 2026-11-24: 1,781 `trade_post` rows (1,587 on Trade) of 747 users; no list in two rows; drift checks 1 to 8 read 0; 139 posts hold rules on their lists (262 rules); `user.multi_post_asks` still exists.

Related changes: `trade-rework` (on hold; not edited here), the set-aside `trade-v2` branch and `slim-list-entries` (open), which also edits the composer's side preview; whichever lands second rebases.

## Goals / Non-Goals

**Goals:** create a post without picking or creating a list; name every new post by a generated label `#P-001`; fill a post by Add objekts or a one-time Copy from a list; change nothing for existing posts on the day; each deploy safe with the previous web build live for minutes.

**Non-goals:** objekts stored outside `list_entries`; post columns for settings; converting existing posts (Open Question 3); post pages by id or number; anything of `trade-rework`.

## Decisions

### 1. A new post's sides are post-only lists

| Option | Changed statements | Debt |
| --- | --- | --- |
| (i) `lead_list_id` nullable, post columns, every reader coalescing | the list-keyed core: `onTradeRowsSql` joins `lists` per side (`packages/api/src/lib/trade-sql.ts:53-64`), `postsCte` keys sides by list id (`services/trade/feed/query.ts:18-49`), candidates, want alerts, offers, chat cards, Market and the pure rank modules: 40 statements and more | none of (ii)'s; the rework's size |
| **(ii) a post-only list behind each side** | a migration, two server listings, eight web listings (decision 5), then the composer (decision 6) | listed below |

Chosen (ii), the owner's pick. A post-only list is a `lists` row with `post_only = true`: made by the composer, named by the post's label, never shown where lists are managed, deleted with the post. Every reader keyed by a list id keeps working: matching, want alerts, offers, chat cards, Market, the drain, rule refresh and `removeReceived` see an ordinary have, sale or want list.

| A post takes | Today, from the list | A new post |
| --- | --- | --- |
| Side type | `list_type` (`schema.ts:94`) | from the composer's kind and options, as `planPost` maps them to list types today (`schemas/trade-post.ts:250`): a have, sale or want lead and an optional want side |
| Profile | `is_profile_bind`, `profile_address` (`schema.ts:95, 97`); have and sale must be bound (`services/trade/lists.ts:12-17`, `schemas/trade-post.ts:178-179`); Add objekts offers its tokens (`features/trade/composer/add-objekts.tsx:85`); the drain deletes by it (`apps/worker/src/job/drain.ts:126-140`) | picked in the composer (default profile first), stored bound; `profile_slug` null, so it takes no profile URL (`schema.ts:119-121`) |
| Currency, hidden serials | `currency`, `hide_serial` (`schema.ts:100, 96`) | fields on the side |
| Description | `description` (`schema.ts:99`) | optional, on the lead, saved with Post (answered 1; decision 6c) |
| Name | `name` (`schema.ts:89`), shown wherever a post is named | the label (decision 3), written at the first Post |
| Ratio for all, Remove on receive | `ratio`, `remove_on_receive` (`schema.ts:112, 114`) | the composer's existing controls |
| Change time | `updated_at` (`schema.ts:108`): idle rule, `trade:post:4` key (`services/trade/feed/entries.ts:179-180`) | the post-only list's, touched by every edit |
| Address | the anchor list's slug: `/trade/@<handle>/<slug>`, `savePost.replaces`, `takeDownPost.slug` (`schemas/trade.ts:331, 335`), the offer page's `to`, `start` (`features/offers/offer-link.ts:44, 56`), chat cards' `listSlug` (`schemas/chat.ts:147-153`), `GET /trade/lists/{listId}/items` | the post-only lead list's slug and id, same shapes (answered 4) |
| `discoverable`, `offer.post_list_id`, `offer_item.list_id`, `want_alert_sent`, hides | list ids (`schema.ts:101, 537, 590, 342-353`), the row (`:234-252`) | unchanged |
| Rules | `list_rule.list_id` | the post-only want list's (decision 4) |
| The owner's own matches | all their lists (`services/trade/feed/viewer.ts:26-35, 86-100`) | post-only lists are theirs, so a new post counts |

Debt, plainly: new posts' objekts stay in `list_entries`; every surface that lists a person's lists to manage them must leave post-only lists out (decision 5); a post's settings sit on one or two `lists` rows until the rework turns each post-only list into post columns, one row into one.

### 2. Existing posts and new posts

| | An existing post (every row today) | A new post |
| --- | --- | --- |
| Title | its lead list's name, as today | `#P-007` |
| Label | shown beside the name, nothing renamed (answered 2) | is the name |
| Where objekts are edited | its lists, from the list page or Edit post, as today | Edit post only |
| Copy from a list | adds into a side's list: its own list, or a post-only list for a side it lacks | adds into its post-only list |
| Deleting a list | deletes or re-leads the post, as today | no list to delete; Edit post and Your posts have "Delete post" (decision 6d) |

An existing post keeps following its lists. Whether one can be made standalone is Open Question 3. The sync option once raised for `trade_entries` is moot: a list-backed post follows its list, and a new post has only its post-only lists.

### 3. The post label

`trade_post.id` starts at 1,000,000 (`schema.ts:265`), so a raw id reads `#P-1000531`.

| Option | Reads | Stability |
| --- | --- | --- |
| Raw id | `#P-1000531` | stable |
| Global number, own sequence | `#P-1782` and growing | never reused |
| **Per-owner number** | `#P-001` for each owner's first row | never reused (a counter, not `max + 1`) |

Per owner, the owner's pick (answered 2): it reads as the owner's example, and a post always shows under its owner's handle. Posts per person reached 29 on 2026-11-23, so three digits hold almost everyone.

- `trade_post_number (user_id text PRIMARY KEY, last integer NOT NULL)`. No foreign key: a `user` row is never deleted, only scrubbed (`packages/api/AGENTS.md`, Account deletion), and a key would lock `"user"` in the migration.
- `trade_post.number integer NOT NULL DEFAULT 0`, unique `(user_id, number)`. The default only lets inserts omit it: a `BEFORE INSERT` trigger always sets it, `INSERT INTO trade_post_number … ON CONFLICT (user_id) DO UPDATE SET last = last + 1 RETURNING last`. The counter row's lock orders a person's inserts; every writer gets a number, old builds included. Without the trigger, a second row at 0 would fail the unique key loudly.
- Backfill by `row_number() OVER (PARTITION BY user_id ORDER BY created_at, id)`, then each counter at its owner's maximum.
- Format: `#P-` and at least three digits. TS `postLabel(n)` uses `padStart`. SQL `postLabelSql(column)` uses `lpad(n::text, greatest(3, length(n::text)), '0')`, since `lpad(n::text, 3, '0')` cuts 1234 to `123`.
- Shows: a new post's label is its post-only lists' `name`, so post blocks, My posts, chat cards, Offer on, notifications, reports and share previews show it with no read change. `/api/v1/trade/people` gains `posts[].number` in deploy B, as do `trade.myPosts` and chat post cards, so an existing post shows its label beside its name (decision 6f). The Discord text and the CSV export are list exports and never meet a post-only list.
- Rows the planner inserts off Trade take a number too, so an owner's posts on Trade may skip numbers.

### 4. Want rules

A new post's want side has the rules of its post-only want list. The composer's Rules section already works by list slug (`features/trade/composer/preview-rules.tsx:54, 309`, `features/list/rules/rule-dialog.tsx:180, 186`), the refresh expands them, and nothing in rule code changes. Copy from a list into a want side copies the source's rules too (`copyRulesIntoTx`, `packages/api/src/services/list/rules/index.ts`), within the 20-rule limit (decision 6e). The 139 posts with rules keep theirs on their lists.

### 5. Where post-only lists show

Two reads list a person's lists. Verified on 2026-11-25, line numbers as of `48540fbe`:

- `fetchOwnedLists("userId")` (`services/list/read.ts:192-235`), the viewer's own lists in `user.currentUser` (`services/account/user.ts:21`). The web plans posts from it (`usePlanLists`, `features/trade/post-plan.ts:8-11`, read at `composer/page.tsx:45`), so it keeps post-only lists and returns `postOnly`.
- `heldProfileLists` (`read.ts:180-190`), the scope of `GET /profiles/{address}/lists` (`routers/list-entries.ts:67-77`) and `profilePreviews` (`:79-82`), and `fetchListPreviews`' slug scope (`read.ts:254`, `GET /lists/previews`). These leave post-only lists out.

In the web, `useUserLists()` (`features/user/hooks.ts:14-17`) feeds every surface; a new `useShelfLists()` leaves post-only lists out.

| Leaves them out (`useShelfLists`) | Keeps them (`useUserLists`) |
| --- | --- |
| My lists menu (`components/layout/user-menu.tsx:234`), `/list` (`routes/(container)/list/index.tsx:38`), Add to list (`features/list/add-to-list-dialog.tsx:174`), Discord format (`features/discord/discord-format-dialog.tsx:53`), chat attach (`features/chat/attach/attach-objekt-dialog.tsx:66`), the Compare page's targets (`features/compare/compare-dialog.tsx:127`), the composer's copy sources and its `hasLists` (`features/trade/composer/copy-list-dialog.tsx:47`, `settings.tsx:76`) | ownership checks (`features/list/use-list-owned.ts:7`, `list-view.tsx:83`), the offer picker's give-from (`features/offers/offer-picker-grids.tsx:251`), Market marks and compare (`features/objekt/drawer/market.tsx:95`, `features/market/use-market-compare.ts:20`, `market-compare-button.tsx:29`), For you and Trade (`routes/(container)/trade/for-you.tsx:46`, `features/trade/*`) |

The split is Open Question 8: a surface for managing lists hides them, and a surface about trading shows them, named by the label.

Reads by slug stay open: `list.findPublic` (`routers/list-crud.ts:33-44`) resolves the offer page's `to` (`features/trade/offer-loader.ts`), `list.find` is the owner's, and a post-only list's entries are public on Trade anyway. A post-only list's own page redirects (deploy B).

### 6. The composer without lists (deploy B)

Checked against `48540fbe` on 2026-11-29; every line below is as of that commit. The 2026-11-25 sketch had one `trade.startPost` making all of a kind's lists at once; 6a replaces it.

**The page.** Kind stays as it is (`composer/settings.tsx:148`, `KindSegment` `:214-258`). The list dropdown, New … list… and Copy a list… go (`ListSelect` `:272-412`; the dialogs `:187-209`). Each side of the kind shows its settings instead: a have or sale side its Cosmo profile (a select only with several, fixed once the side has a list, since `list.edit` keeps a bound list's address, `services/list/edit.ts:102-106`) and Hide serials; a sale side its currency and Also open to swaps; a want side Remove objekts I get in a trade. Also pay stays as it is. A post-level Description field follows the sides. An existing post opens on its own lists, each shown by its name, with no dropdown; Edit list is the pencil in the preview.

**6a. A side's list is made on that side's first edit.** `trade.startSide` makes one post-only list through `prepareList` and `writeList` (`services/list/create.ts:107-147, 152-221`) and returns its slug. Add objekts, Copy from a list… and Add rule on a side with no list call it, then open on the slug; from there `PickedSide`, `useSideDialogs`, `AddObjektsSheet`, `AllObjektsSheet`, `PreviewRules` and `ListRatioControl` run unchanged (`composer/preview.tsx:228-398`, `use-side-dialogs.tsx:53-133`). It takes the side's settings, so the list is made complete, and a name the web sends in the viewer's language ("New post"), as Copy's "(copy)" name is sent; Post replaces it with the label.

| Option                                                         | Cost                                                                                                             |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| All the kind's lists at the first edit (the 2026-11-25 sketch) | a kind change or Also swap leaves a list the post never uses, which then shows as a draft or posts an empty side |
| **One list per side, at its first edit**                       | a draft's lists need a key that groups them (6b)                                                                 |

`writeList` gains a server-only `postOnly` and `createdAt` (never on `createListInputSchema`, so `list.create` and `list.copy` cannot set them) and an optional `locked`, so a caller holding `lockPosts` passes it in. A post-only insert writes `profile_slug` null, which `lists_post_only_no_profile_slug` requires. `list.edit` on a post-only list keeps its `name` and keeps `profile_slug` null: today it would generate a profile slug for a bound list (`edit.ts:77-93`) and fail that CHECK, a fault deploy A could not reach, since no post-only list exists yet.

**6b. A draft is post-only lists in no row, grouped by `created_at`** (answered 5). A second side of the same post passes `with`, the slug of a side that already has a list, or on Edit post the anchor; the new list takes that list's `created_at`. `trade.myDrafts` groups the viewer's post-only lists in no row by `created_at`, one draft per group. With `with`, `startSide` returns the group's existing list of that role instead of making a second, so a second side started twice makes one list. A first side has no group to look in and always makes a new list; the web sends one start at a time per composer page (`useStartSide`), which stops a double click.

| Option                                             | Why not                                                                                          |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| A `trade_post` row per draft, both sides off Trade | answer 5 puts drafts in no row; the insert would also take a post number for a post never posted |
| A column naming the draft                          | a migration in a deploy planned without one, and the rework replaces post-only lists anyway      |
| One draft per person                               | narrows the owner's "drafts"                                                                     |
| A key in the slug or the name                      | stored in text a person sees or types                                                            |

Nothing else writes a post-only list's `created_at`. Two drafts begun in the same microsecond would read as one; with at most one list per role per draft (`notPostedOf` splits a group that holds two of a role), the cost is one odd draft, never a lost list. A side added on Edit post of a posted new post and then abandoned is a post-only list in no row whose group holds a posted list; it reads as a draft of its own, and the next Edit post's `startSide` for that role returns it again.

**6c. Post.** `trade.savePost` keeps its input (`schemas/trade.ts:321-332`) and gains an optional `description`. After `writePosts`, in the same transaction:

- the row's post-only lists take `postLabelSql(number)` as `name`, written only where it differs, so a re-post leaves them as they are;
- `description`, when sent, goes to the post's lead when that list is post-only, and the row's other post-only list loses its own, so the post shows one;
- when no `description` is sent and the lead changes between two post-only lists (Swap to Buy), the new lead takes the old lead's description, so the post keeps its text;
- each post-only list the plan drops (`plan.off`) goes to the same `writePosts` call as `removed`, and is deleted at the end of the transaction. Passed only as off, a dropped side would get a row of its own, whose insert takes a number from the owner's counter (`trade_post_number_fill`) that is never returned; the local proof found that gap and the fix. A dropped post-only list would otherwise sit in no row and read as a draft.

A side dropped from a draft that has no row (a kind change, Also swap off) is deleted at once through `list.delete`, after the composer confirms when it holds objekts or rules. No row holds it, so the delete touches no post.

**6d. Delete post.** `trade.deletePost { slug }` takes any post-only list of a post or draft. In a row, it deletes every list of that row, refusing `trade_post_not_post_only` when one is not post-only; in no row, it deletes the draft item the slug names (`draftItemIds`): the group's lists less any another split item of that group shows (6b). One transaction: `lockPosts`, `writePosts({ removed })`, the delete. Edit post of a post whose lists are all post-only, and Your posts' menu for such a post or a draft, offer it. An existing post keeps Take off Trade only, and its lists stay on `/list`.

**6e. Copy from a list.** `list.copyInto { slug, sourceSlug }` adds a list's entries to a side's list: `planCopy` with the target's binding (`services/list/copy.ts:35-101`), minus what the target already holds (`withoutHeld`, beside `buildCopyRows` in `lib/list-copy.ts`), then `insertCopyRows` (`:104-112`), and `copyRulesIntoTx` want to want, which copies only the source's rules whose definition the target does not already hold (`rulesNotHeld`), so copying one list twice adds its rules once. `list.copyIntoPreview` returns the same counts first. It adds and never replaces: the target's Ratio for all, currency and settings stay; an entry carries its own ratio, else the source list's Ratio for all, within a type (`carriesRatios`); prices sale to sale (`carriesPrices`). Rules past the 20-rule limit refuse the whole copy with `list_rule_limit`, as Add rule does; only the write checks it, not the preview. Sources are the viewer's shelf lists (`useShelfLists`). The insert's `onConflictDoNothing` skips only a repeated copy (`list_entries_list_objekt_uniq`); a collection entry has no unique key, so the skip is `withoutHeld`'s.

**6f. Labels.** The trigger numbers every row (decision 3). `GET /api/v1/trade/people` posts, `trade.myPosts` and chat post cards gain `number`, read from the row through `fetchPostRows` (`services/trade/feed/entries.ts:71-74`). A new post's name is its label, so a post-only side's strip reads its role alone and links to no list page (`post-side-strip.tsx:61-74`, `:148-160`; `post-side.tsx:252-279`; `side-items-sheet.tsx:213, 268`). Every post shows its label once, after its tags; an existing post's lists keep their names beside it (answered 2). The web tells a post named by its label from the name: `namedByLabel(name, number)` is `name === postLabel(number)`.

| Option                              | Why not                                                                                                           |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `postOnly` on the feed's side lists | a public field on `/api/v1` for a storage detail the rework removes                                               |
| **name equals the label**           | a shelf list its owner named `#P-003`, leading post 3, also reads as a label; it loses only its strip's list link |

**6g. List pages and links.** Post it after create (`features/list/create-list-dialog.tsx:59, 75-97, 108-129`) and the Trade line's Post it (`features/trade/trade-line.tsx:85-97`, shown by `edit-list-dialog.tsx:170-180`) go; a list in a post keeps Edit post, and one in no post reads a hint to copy it into a post. `/list/<slug>` of a post-only list redirects: its owner to Edit post when a post holds the list (`startForList`), else to Browse, where Your posts lists it; anyone else to the post page while it is on Trade (`tradePostLink`, `features/list/list-link.ts:40-51`), else not found. So every link that opens a list page still lands somewhere: want alerts open For you with the list as Compare with (`features/notifications/notification-items.tsx:275-276`), not a list page; Market's View list (`objekt/drawer/market-row.tsx:149, 162`), chat objekt cards (`chat/thread/objekt-card-message.tsx:53`), the chat post card's Open for its owner (`chat/thread/post-card-message.tsx:96`), Matched with your lists (`trade/matched-lists.tsx:64, 92`), Compare with's empty state (`trade/no-matches.tsx:80`) and the report console (`moderation/console/report-post.tsx:103`) all reach the post or Edit post through the redirect. The near-match fix opens Edit post for a list in a post, as today, and the list page for one in no post, whose form sets its Open to (`features/trade/near-note.tsx:56`).

**6h. Old links and tabs.** `resolveStart` (`composer/link.ts:58-77`) keeps a side's slug only for a post-only list, or a list of the post `edit` names, so a Post it link from before deploy B opens an empty new post on its kind. A composer tab from before B keeps its dropdown and still saves, since `savePost`'s input is unchanged (Risks).

**Later changes.** `whole-post-ratio` adds its columns to `trade_post`, not to lists, so B's post-level fields (kind, Also pay, description) are the only post settings still on lists. A page by number reads `number`, which B exposes, and needs no change to the side model. Multiple Want adds want sides; B's side is a role with a slug, so another want side is another `startSide` with `with`.

### 7. Deploy plan

| # | Migrations | Web | Worker | Visible | Rollback floor | Gate before the next |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | `drop_multi_post_asks`, in a migrate run of its own | none | none | no | unchanged (at or above `8b05487c`) | the column reads gone, read-only |
| A | `post_only_lists`: `lists.post_only`, `trade_post_number`, `trade_post.number`, its trigger and backfill | listings leave post-only lists out; `postOnly` on the viewer's lists; `postLabel`, `postLabelSql` | none (a rebuild of the same commit is harmless) | no | the previous web: nothing writes `post_only` yet, and the trigger numbers any build's rows | numbers unique per owner, counters at each owner's maximum, drift 0 |
| B | none | the composer without lists: `trade.startSide`, `trade.deletePost`, `trade.myDrafts`, `list.copyInto` and its preview, the label written at Post, `number` on posts, drafts and Delete post in Your posts, list page changes | none | yes | deploy A web until the first post-only list; after it, deploy B (an older web shows the old composer and leaves a post-only list's page unredirected, though post-only lists stay off every listing) | the owner makes a Swap, a Sell and a Buy post on production, checked read-only (tasks 3.18) |

**Specs.** C1 and deploy A changed nothing anyone could see, so the change carried no deltas until deploy B (`.openspec.yaml` no longer sets `skip_specs`). The deltas under `specs/` describe the behaviour once B is live. They also state deploy A's listing rule (a post's own lists stay off list listings, on the web and on `/api/v1`), since it first becomes observable when B makes a post-only list. Requirements whose text still holds keep their scenarios that name a list a post holds; on Edit post of an existing post those lists are still its lists.

C1 runs alone because drizzle runs every pending folder in one transaction (`drizzle-orm` `pg-core/async/session.js`, `migrate`), and its `ACCESS EXCLUSIVE` on `"user"` beside A's locks on `lists` would wait against writers that lock `user` rows before lists.

## Local proof (deploy A and C1, 2026-11-25)

- **Review** (Opus, throwaway Postgres 18.4 at production row counts): the migration ran in about 30 ms; against a held lock it failed cleanly after about 1 s and rolled back. 20 parallel inserts gave no gaps and no duplicate numbers; a deleted post's number did not return; `postLabelSql` and `postLabel` agreed from 1 to 2,147,483,647. Four findings, all applied: `postOnly` moved off `baseListSchema` onto `ownListSchema` (it had reached two `/api/v1` schemas); the `/list` loader prefetches the page's own slugs; the lock-order rule for `trade_post` inserts is in `packages/db/AGENTS.md`; the run order of C1 and deploy A is in tasks 1.5 and 2.8.
- **Local database:** C1 applied alone (the column is gone), then deploy A in its own run. All 411 posts are numbered per owner from 1 with no gap or duplicate, every counter equals its owner's highest number, no list is post-only, `db:generate` reports no change, and the drift script reads 0.
- **`/api/v1/spec.json`:** no property named `postOnly`, `post_only` or `number` in any schema.
- **A new post** by `localtest1` took number 6 with the counter at 5 before; taking it off Trade and posting again kept the row and the number.
- **One list set post-only by SQL** left the user menu, `/list`, Add to list, Discord format, chat attach, the Compare dialog, the composer's Copy a list, `GET /api/v1/profiles/{address}/lists` and the previews, and stayed in For you's Compare with, the offer builder's give-from and the composer's list dropdowns. No other list changed anywhere. Its list page still opened by slug, as expected until deploy B.
- Everything was restored: no proof list remains, `lists` and `trade_post` are back to their counts, and the counter stays at 6, since numbers never return.
- Not run: `bun run check` as one command (lint, typecheck, tests and the web build ran separately and passed).

## Local proof (deploy B)

2026-11-29 and 2026-11-30, on `trade-entries-b` uncommitted, against the local `prodcopy` database through `.env.local`, as `localtest1`, in the browser through `browser-use` in isolated contexts. The local copy held `localtest1` with no linked address and no lists, so the first pass ran the want-side checks only. With the owner's approval, one raw `user_address` row (id 16361964) then linked `localtest1` to a real address no local account held, with 196 objekts (177 transferable) in the indexer, for the second pass; it was deleted at the end.

- **Checks:** `bun run check --filter=web --filter=@repo/api --filter=@repo/db` and `bun run build --filter=web` pass.
- **Before:** `localtest1` held 0 lists, 0 posts, 0 entries, no `user_address` row and no `trade_post_number` row; the database held 9,592 lists, 1,888 posts and 1,101,573 entries.
- **Swap, Add objekts on Has:** one post-only have list, named "New post", `profile_slug` null, bound to the address. Add rule on Wants then made the want list with `with`, sharing the have list's `created_at`. Leaving lists the draft under Not on Trade as "Not posted yet" (Has 5, Rules 1), and `GET /api/v1/profiles/<address>/lists` returns none of its lists. Pass.
- **Copy from a list** (on a Buy side, from a shelf want list with a rule): the counts show first (Adds 3, Leaves out 0, Already there 0); the objekts, the rule and its entries arrive; a second copy adds nothing (Already there 3) and leaves one rule. `/list` and the My lists menu show only the shelf list. Pass.
- **Continue, description, Post:** the Swap draft posted as one row with `number` 3 (the old `last` was 2), both lists named `#P-003`, the description on the lead only. A Buy post earlier took 1 (no counter before) and is Buying only. The drift script reads 0 on checks 1 to 8 after each pass. Pass.
- **Edit post, Hide serials, Swap to Buy:** Hide serials on Has saves at once and keeps `profile_slug` null and the name; switching to Buy asks "Remove Have?", and Save deletes the have list, leaves the row with the want list alone, keeps `number` 3, and moves the description to the new lead. Buy to Swap and Swap to Buy on a want-only post keep the description and the number. Pass; the number burned on Save is the bug below, now fixed.
- **Take off Trade, Post again:** Your posts lists it under Not on Trade as `#P-001` "Off Trade"; Post again brings back the same row and number. Pass.
- **`/list/<slug>`:** as the owner, Edit post while on Trade and Browse while off. Signed out, the want list's slug of a Swap post on Trade opens the post page at `/trade/@<address>/<have slug>`; off Trade it reads not found. Pass.
- **Sell:** Add objekts is disabled with "Set a currency first." until a currency is set; posting gives a WTS row (`#P-005`) whose sale list shows on Market (`GET /api/v1/market/<collection>/listings`). Also open to swaps adds a want side through `with`, sharing the sale list's `created_at`, and turning it off asks "Remove Want?" and deletes that list. Pass.
- **Kind change on a draft:** a draft holding objekts asks with its counts, and Remove deletes the list at once; the same on a Continued draft leaves no draft in the database or Your posts. Pass.
- **Split draft:** on Edit post of a posted Buy, Swap and Add objekts on Has made a have list sharing the posted want list's `created_at`; abandoned, it shows as its own draft (Has 2), and Delete post on it removes that list alone, leaving the posted post, its list and its 120 entries. Pass.
- **An existing post** (made from a shelf list through `trade.savePost`, as an open tab from before deploy B sends it): `/trade` and Your posts show `#P-002` beside its name; its Edit post has no dropdown and no Delete post, nor has its Your posts menu. Pass. The chat post card was not run (it needs a conversation with another account).
- **Post-only side strip and sheet:** the strip reads its role alone with no list link; the "+N" sheet titles itself "Want · #P-001", shows the description, the rule and the objekts, and links to no list page. Pass.
- **Focus:** a started side's sheet or dialog takes focus (the sheet its Close button, Copy its picker, Add rule its first choice); on close, focus returns to the side's Add objekts or Copy from a list… button. Pass.
- **Copy into itself:** `list.copyInto` and its preview refuse `list_copy_same` and write nothing; the picker never offers the target. Pass.
- **Delete post:** on posted post-only posts (from Edit post) and on drafts (from Your posts), the lists, entries and rules go, and `trade_post_number.last` keeps its value. Pass.
- **Old links:** `/trade/new?kind=swap&have=<another user's have slug>` and `?kind=buy&want=<own shelf slug>` open their kind with the side empty. Pass.
- **After:** `localtest1` holds 0 lists, 0 posts, 0 entries and 0 `user_address` rows; the database holds 9,592 lists, 1,888 posts and 1,101,573 entries, as before. `trade_post_number.last` for `localtest1` is 10 after the re-check below.

**Bug, fixed: Save that drops a post-only side burned a post number.** `savePost`'s first `writePosts` sent the dropped list as `on: false`, which gave it an off-Trade row of its own; the trigger numbered that row and the drop step deleted it, so the next post skipped a number (`#P-004` and `#P-007` were never shown). The fix passes the dropped post-only lists as `removed` in the first `writePosts` and drops the second one. Re-checked 2026-11-30 with the same fixture (`user_address` id 16361965, deleted after), from `last` 7: a Swap posted as `#P-008`; Edit post, Buy, Remove, Save kept 8, deleted the have list, left the want list leading with the description, and left `last` at 8 and `trade_post_id_seq` unmoved; a Sell with Also open to swaps posted as `#P-009`, and Edit post turning Also swap off and saving deleted its want list with `last` still 9; the next Buy posted as `#P-010`, with no gap. The drift script reads 0. Every proof row went through Delete post; `localtest1` is back to 0 lists, posts, entries and `user_address` rows, the database-wide counts match the before ones, and `last` is 10.

**Observations, not bugs:** pressing Copy from a list… starts the side, so cancelling the dialog leaves an empty draft, as 6a has it. The leave dialog's button reads Discard while its text says the draft stays, and after a kind change removed a draft's only side it still says so. Some hints still speak of lists: "Pick a want list first.", "Pick at least one list." and "then you can add a want list." The person line on Browse and the post page counts post-only lists in "N lists". A want-only draft reads as Swap in Your posts.

## As built

- **C1** (`a94545ec`, 2026-11-25): the owner pushed and ran the migrate. Read-only on production after: `user.multi_post_asks` is gone (count 0), the migration is recorded, and the drift script reads 0 on checks 1 to 8 over 1,787 rows (its note counts 20 offers with no post id, as before).
- **Deploy A, before** (2026-11-29, read-only on production): the drift script reads 0 on checks 1 to 8 over 1,962 rows (its note counts 28 offers with no post id); 795 owners, at most 29 posts each; no `post_only` column or `trade_post_number` table yet; 126 migrations recorded, so deploy A's folder is the only one pending. Committed as `48540fbe` on `trade-entries-a`.
- **Deploy A, after** (2026-11-29, `48540fbe`, read-only on production): 127 migrations recorded; trigger `trade_post_number_fill` present and enabled; all 1,962 posts numbered per owner from 1 with no gap, duplicate or 0; 795 counters, each equal to its owner's highest number (their sum is 1,962); no list is post-only; the drift script reads 0 on checks 1 to 8. No post had been made since the deploy, so a new post's number is still unchecked.
- **Deploy B, after** (task 3.18, read 2026-12-07, read-only on production; deploy B has been live since about 2026-12-02 at `eee160e2`): 784 post-only lists. 713 sit in a row, each named by its row's label and none with a profile slug. 71 sit in no row; they were not read one by one, and are taken as the drafts users have left since, which is how a draft is stored (the task's 0 was meant for the minute after the owner's own test posts). No owner's `trade_post_number.last` is below their highest `number`. The drift script reads 0 on checks 1 to 8 over 2,375 rows (its note counts 28 offers with no post id, as before). Signed out, for one user's post made without lists rather than the owner's three: `GET /api/v1/trade/people?person=<id>` carries `number` on the post, `GET /api/v1/profiles/<address>/lists` returns the user's two shelf lists and no post-only one, and `/list/<its post-only slug>` redirects to the post's page. The "before" reads of 3.18 were not recorded.

## Parked: objekts in `trade_entries`

Built 2026-11-24 to 25 and parked unapplied on production at `.claude/worktrees/prototypes/trade-entries-deploy1/` (git-excluded): `working-tree.patch`, the migration folder, `trigger-proof/`, the three research maps (`map-writers.md`, `map-readers.md`, `map-web.md`) and the planning files as they were (`design-with-deploy1.md`, `tasks-with-deploy1.md`, `proposal-with-deploy1.md`).

- **What it was.** `trade_entries (id, post_id, side, collection_slug, objekt_id, rule_id, price, is_qyop, note, ratio, created_at)`, backfilled from each row's lists (504,973 rows on 2026-11-24, the `SELECT` in 644 ms) and kept equal to them by five triggers: three statement-level ones on `list_entries`, two row-level ones on `trade_post`; a claim gave a list's entries to the row that took it last.
- **What was proven.** On a throwaway Postgres 18 with production row counts, and locally as `localtest1` through the app: drift 0 after every write shape, merge order, cascade and race; the migration held its locks about 2 s.
- **The deadlock finding.** An entry delete or update locks its entry row before any trigger runs; the triggers then took the list `FOR KEY SHARE`, while a list delete takes the list first and cascades to the entries. Either side could be aborted. The only fix is for entry writers to lock the list before their statement. Without the triggers the class does not exist: today's entry writers (`services/list/entries.ts:245`, `drain.ts:118, 235`, `received.ts:15`) and `deleteList` take only their usual locks, so this change needs no lock-order fix.
- **Shared ids.** `trade_entries.id` defaulted to `list_entries_id_seq`, so a mirrored row kept its entry's id, keeping the want-alert cursor, the cached `FeedEntry.id`, public `entryId` and open tabs' `entryIds` valid.
- **For a later step that moves posts off lists.** Take the id-sharing idea, the mirror as a transition device (it needs no writer change and survives the old build and an un-rebuilt worker), the deadlock rule, the reader inventory in `map-readers.md` with its timing gates, and the lesson that drizzle does not track triggers. Do not take the row shape: lots and sets need their own.
- **Local database.** It still holds the table, its five triggers and the migration's row in `drizzle.__drizzle_migrations`. Dropping them needs the owner's approval; production never had them.

## Cleanup

Leftovers of the `trade_post` chain, checked against the code on 2026-11-24.

| Leftover | Where | Verdict | Takes it | Fork-free |
| --- | --- | --- | --- | --- |
| `user.multi_post_asks` | database only; retired by `20261115202725_retire_multi_post_asks` | safe now: nothing reads it (`schemas/user.test.ts:8` checks the old key is stripped) | C1 | yes |
| "Check 2 … until `shared-lists`" | drift script, `apps/worker/AGENTS.md`, `packages/db/AGENTS.md` | reworded in the tree | C1 | yes |
| Offer slug fallbacks | `schemas/offer.ts:178-182, 219-220`; `services/offer/index.ts:131-150`; `services/offer/picker/index.ts:156-159, 308-312, 339-344, 400-438`; web `offer-link.ts:50, 76, 158`, `features/offers/builder/` | not safe as listed: today's web sends `wantList` without `postId` (`builder/post-choice.ts:220-222`) and renders `postName`, `postSlug`, `wantSlug` (`builder/form.tsx:137, 191`, `matches-line.tsx:171`) | own change | yes |
| `offer.post_list_id` | `schema.ts:537` | kept: the "Offer on" fallback; post-only lists keep it meaningful | the rework | yes |
| `lists.discoverable`, `lists_trade_discoverable_idx` | `schema.ts:101, 125-127` | kept: read by Marketplace, offers, the picker, want alerts; `lists_trade_feed_idx` is already gone | the rework | yes |
| `lists.match_have`, `match_sale`, `takes_swaps` | `schema.ts:102-107` | kept (owner, 2026-11-22) | none | yes |
| `savePost.replaces`, `takeDownPost.slug`, `trade.unshownEntries.slug`, `trade.sideItems` by list id | `schemas/trade.ts:141-145, 321-338` | kept: exact while one row per list; post-only slugs use them too | post addresses (Open Question 4) | no |
| Offer page `to`, `start`, suggest `lead`, chat card `listSlug` | `offer-link.ts:44, 56`; `schemas/offer.ts:222`; `schemas/chat.ts:143-151` | kept for good | none | yes |
| `linkedListId` names | 62 non-test hits | kept: open tabs read and send it | none | yes |
| `PostChange.newPost` | `lib/trade-post-rows.ts:305, 339, 353` | never sent; removing it drops model-test coverage | the rework (the planner retires) | yes |
| Post page by id | not built | parked by the owner 2026-11-16 | Open Question 4 | no |

Outside the chain: `user_address.private_profile`, `private_serial`, `hide_transfer`, `hide_nickname` await the owner's drop approval (`packages/db/AGENTS.md`).

## Risks / Trade-offs

- **A listing forgets `post_only`.** A later surface that lists a person's lists shows post-only lists named `#P-…`. Mitigation: the server predicate sits in `heldProfileLists`, the web reads `useShelfLists`, and `packages/api/docs/lists.md` records the rule.
- **The number trigger runs on every row insert.** It serializes a person's inserts on the counter row, which `lockTradeLists` already serializes. Drizzle does not track it: a migration that drops or renames `trade_post.number` or `user_id` drops the trigger and its function first, by hand (`packages/db/AGENTS.md`, Trade posts).
- **Migration locks.** A takes `lists` `ACCESS EXCLUSIVE` (1 s `lock_timeout`), then `trade_post` with `NOWAIT`, as `hidden_trade_post_by_row` did; on 9,411 lists and 1,783 rows it holds them for milliseconds. A failure rolls back; rerun.
- **Drafts pile up** as post-only lists in no row (answered 5: nothing deletes them on its own). Each shows in Your posts with Delete, so a person sees what they keep.
- **A draft's key is a timestamp.** A writer that set a post-only list's `created_at` other than `startSide`'s copy would split or merge drafts. Only `writeList` inserts lists, and nothing updates `created_at`; `packages/db/AGENTS.md` records the rule (task 3.19).
- **The label test is by name.** `namedByLabel` reads a shelf list named exactly like its post's label as a label; such a side loses only its strip's link to its list page.
- **Shelf lists cannot go back on Trade on their own.** With Post it gone, an existing post taken off Trade returns only by copying its lists into a new post (Open Question 9).
- **Labels written into `lists.name`** freeze the format; a later format rewrites those names.
- **Old composer tabs** after deploy B keep the list dropdown and still save, since `savePost`'s input only gains an optional field. Such a tab can still post a shelf list until it reloads.
- **No lock-order fix is needed:** the list-delete deadlock came only from the parked triggers (Parked).

## Open Questions

Answered by the owner on 2026-11-29 (1, 2, 4, 5), or taken as recommended (6, 7: the owner accepted the recommended defaults without a separate answer). 3 and 8 stand as recommended. 9 and 10 are decisions this spec made for deploy B; the owner can change either before a builder starts on task 3.13 or 3.15.

1. **Does a post keep an optional description?** **Answered (a), 2026-11-29:** yes, optional, in the composer, stored on the post-only lead list's `description` (decision 6c).
2. **Which label, and do existing posts show it?** **Answered 2026-11-29:** per-owner `#P-001` (live since deploy A), and existing posts show the label beside their name; nothing is renamed (decision 6f).
3. **May an existing post become standalone?** (a) No. (b) Edit post offers "Make this post standalone": each side is copied into a post-only list, rules included, and the post swaps to them, keeping its id. **Recommend (a) now, (b) when asked:** nothing changes for existing posts. Blocks nothing with (a).
4. **What is a new post's address?** **Answered (a), 2026-11-29:** its post-only lead list's slug, `/trade/@<handle>/<slug>`, as today; no route or input change. A page by `#P-` number is a later change of its own.
5. **When does a new post exist, and what happens to one never posted?** **Answered (a), 2026-11-29:** from the first edit; post-only lists in no row show in Your posts as "Not posted yet" with Continue and Delete. Nothing deletes drafts automatically (decision 6b).
6. **What does Copy from a list carry?** **Taken as recommended, 2026-11-29:** `list.copy`'s conversion to the side's binding, prices sale to sale, ratios within a type, rules want to want, added once, duplicates skipped, never replacing, counts shown first (decision 6e).
7. **Are the list page changes acceptable?** **Taken as recommended, 2026-11-29:** list pages lose Post it after create and Edit list's Post it; a list leading a post keeps its badge and Edit post (decision 6g).
8. **Where do post-only lists show among your lists?** **Recommend:** hidden where lists are managed (My lists menu, `/list`, Add to list, Discord format, chat attach, the Compare page, copy sources, profile lists); shown, by label, where trading reads them (For you, Compare with, the offer picker, Market marks). Live since deploy A.
9. **Which posts off Trade does Your posts list?** **Answered 2026-11-29: this spec's answer, accepted by the owner.** drafts, and new posts taken off Trade (every list post-only), each with Continue or Post again and Delete. An existing post taken off Trade is not listed: its lists stay on `/list`, and it returns to Trade only by copying them into a new post. The other way lists every off-Trade row, existing pairs included, so their owners can post them again; it shows posts some owners took off long ago.
10. **Where does `/list/<slug>` of a post-only list send a visitor?** **Answered 2026-11-29: this spec's answer, accepted by the owner.** to the post page while the post is on Trade, else not found. Its owner goes to Edit post, or to Browse for a draft or a post off Trade.
