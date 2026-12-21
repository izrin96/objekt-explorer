# Design

## Context

`trade-entries` deploy B (live since about 2026-12-02) made a new post's sides post-only lists: `lists` rows with `post_only`, made by the composer, named by the post's label at Post, hidden where lists are managed (`trade-entries` design.md, Decisions 1, 3, 6). A post made before it holds shelf lists (the owner's own, on `/list`) and follows them live, since a post side is its list. This change gives every post an optional name and lets a new post's side follow a shelf list again. Motivation: proposal.md, Why.

Owner decisions, 2026-12-05, both settled:

- **Post name, public.** Optional, typed in the composer, shown to everyone beside the label. Reverses the 2026-11-25 "no need to name the post".
- **Follow a list, live.** A composer side may follow one of the owner's shelf lists, as posts made before deploy B do; Copy from a list… stays the one-time copy. Live follow, not a manual "Update from list" button.

Open Question 1, answered 2026-12-05: a named post shows its name, then the label muted (`LABEL_WITH_NAME = true`).

Verified in the code (`main` at `591376c8`; this checkout is `post-offer-rules-a`, which lacks that commit, so `post-block.tsx` and `post-side.tsx` lines are `main`'s, and `trade-post-rows.ts` lines are `main`'s, since `c74fdc71` edits it):

| Fact | Where |
| --- | --- |
| A feed side is post-only when its list's name equals its post's label; feed lists carry no `postOnly` | `schemas/trade-post.ts:506-512`, `post-block.tsx:129-131` |
| Post writes the label into each post-only list's `name`, and `list.edit` keeps it | `services/trade/post.ts:90-102`, `packages/db/AGENTS.md` (Post-only lists) |
| `planPost` refuses a list only when a post **on Trade** holds it (`trade_post_list_in_post`) | `schemas/trade-post.ts:183-186`, `:290-297` |
| A list that ever led a row keeps one: picking it again re-uses that row, its id, number and hides | `lib/trade-post-rows.ts:98`, `:113-133` |
| The loader keeps a side's slug only for a post-only list or a list of the edited post | `composer/link.ts:54-86` |
| `with` is the first picked slug, shelf or not; `startSide` gives the new list that list's `created_at` | `composer/page.tsx:123`, `services/trade/side.ts:43-54`, `services/trade/draft-group.ts:9-35` |
| A sent description is dropped when the lead is a shelf list, but still clears the post-only want list's own | `services/trade/post.ts:104-118` |
| `deletePost` refuses a row holding a shelf list | `services/trade/post.ts:175-183` |
| `trade.myDrafts` reads post-only lists only, and drops a row holding a shelf list | `services/trade/feed/drafts.ts:27-41`, `lib/trade-drafts.ts:131-133` |
| A kind change asks before dropping a side only when the slot empties | `composer-choice.ts:45-50`, `composer/page.tsx:147-175` |
| Leaving asks only for kind, sides and options; a typed description leaves without asking | `composer/link.ts:93-107`, `composer/page.tsx:102` |
| A shelf side already renders by its list's name, with Edit list, in the preview and the settings | `composer/preview.tsx:150`, `:388-403`; `composer/side-settings.tsx:59-63` |
| `rowBlock` (unbound, or in another post, partner included) has no caller since deploy B | `schemas/trade-post.ts:352-379` |
| The unpair prompt still runs over `planPost`'s refusal | `composer/settings.tsx:53-71` |
| Your posts: Delete post only when every list is post-only; "Follows your lists" otherwise | `my-posts.tsx:264-272`, `:354-364` |

## Goals / Non-Goals

**Goals:** a name a person can find a post by, on every surface that shows the label; a side that follows a list exactly as posts from before deploy B do; every combination of own and followed sides savable, deletable and listed; each deploy safe with the previous web build live for minutes; the label choice cheap to switch.

**Non-Goals:** a manual sync model; a post-level description column; the name where a post is named through its lead list's name (Open Question 4); converting posts between storage models; anything of `trade-rework`.

## Decisions

### 1. The name is a column on `trade_post`

| Option | Why not |
| --- | --- |
| Rename the post-only lead list | breaks post-only detection, which needs the label in the name; a post that follows lists on both sides has no list of its own to hold it |
| A column on `lists` | two lists per post, and a shelf list's name is its own |
| **`trade_post.name text`, nullable** | none: the row is the post, survives Edit post (`packages/db/AGENTS.md`, Trade posts), and every post reader already reads it |

- **Shape.** `name text` with `CHECK (name IS NULL OR char_length(name) BETWEEN 1 AND 60)`. Null is no name.
- **Input.** `postNameSchema` in `schemas/trade.ts`: newlines and tabs to spaces, runs of spaces to one, the hidden characters `normalizeUserText` strips (`schemas/common/user-text.ts`), trimmed; empty is null; at most 60 characters counted as code points, as Postgres `char_length` counts them, so the schema and the CHECK agree on emoji (as built; see "Deploy A as built"). 60 holds the user's own example ("Offering 10 - Have idntt Jump Up", 32) with room (Open Question 2).
- **Moderation.** As list names: no word filter exists for any user text in `packages/api`, so none is added. A report keeps the name (Decision 9); a viewer can hide or report the post.
- **Write.** `savePost` takes `name: postNameSchema.nullish()`: absent keeps the stored name (an open tab sends none), null clears, text sets. After `writePosts`, in the same transaction, it updates the row holding `plan.lead` (the lowest such row, the lookup the description uses, `post.ts:105-110`). A save that brings an earlier post back (Decision 5) keeps that post's name unless one is sent.
- **Read.** `fetchPostRows` (`services/trade/feed/entries.ts:71-79`) selects `name` beside `number`, so the feed (`posts.ts:181-183`), `trade.myPosts` (`mine.ts:56-58`) and the person and post pages get it with no new query. Chat cards (`post-cards.ts:157`, `:162`), `trade.myDrafts` and report snapshots read it from the row they already read. No cache stores a post's row: `trade:post:4` holds entries only (`entries.ts:184-187`), so no key version moves.

### 2. Name and label on screen

| Surface | Today | Recommended | The owner's alternative |
| --- | --- | --- | --- |
| Post block lead (Browse, For you, person and post pages; `post-block.tsx:121-127`) | tags, label (muted, mono) | tags, name, label (muted, mono) | tags, name |
| ⋯ menu's accessible name (`post-block.tsx:360`) | "More actions for the post `#P-004`", or the anchor list's name | the name and the label; unnamed as today | the name; unnamed as today |
| Show all item and "+N" sheet title of a post-only side (`post-block.tsx:266-268`, `side-items-sheet.tsx:214-217`) | "Show all: Have"; "Have · `#P-004`" | item unchanged; "Have · Spare SeoYeons `#P-004`" | item unchanged; "Have · Spare SeoYeons" |
| Your posts entry (`my-posts.tsx:283`) and Not on Trade item (`:411`) | kind, label | kind, name, label | kind, name |
| Chat post card (`chat/thread/post-card-message.tsx:46-54`) | "mina's trade post", label | as today, the name on a line of its own under it | "mina's trade post", the name in place of the label |
| Follow dialog's "In your post …" reason | (new) | name and label | name |
| A post-only list's `name`, read as the post's name by Offer on, alerts, Compare with, the give side, Market marks, reports | label | label | label |
| `/api/v1` `number`; `name` | `number` | both | both |

**Recommended:** a named post shows its name in the lead and keeps the label after it, muted; an unnamed post shows the label alone, as today. The label never leaves storage or the API. Reasons:

- The name is optional, so unnamed posts still need the label, and one person's posts would read two ways.
- Names are not unique; the label is. Two posts named "Spares" stay apart only by it.
- Offer on, notifications, Compare with and the give side name a new post through its lists' `name`, which is the label (row above). Hidden on the post, the label would still reach a viewer there with nothing on the post to match it.
- The planned post page by number addresses a post by its label.
- Post-only detection (`namedByLabel`) depends on the label naming the list; that holds either way, since both keep storage.

**Switching.** One pure helper, `postTitle({ name, number })` in `schemas/trade-post.ts`, returns `{ name: string | null; label: string | null }`, governed by one constant, `LABEL_WITH_NAME`. One web component, `PostTitle` (`features/trade/post-title.tsx`), draws it, and `postTitleText` gives the plain string for accessible names and sheet titles. Every surface in the table goes through them (tasks 2.5 to 2.8), so the alternative is the constant, its test, and the spec's scenarios that show a label beside a name.

### 3. Named posts with list-backed sides

A post that follows lists keeps naming them on its sides: the strip's "HAVE · spares" link, Your posts' "Offering spares". The name names the post, not a side, so both show: Your posts reads "Swap · Spare SeoYeons `#P-004` · Offering spares · Looking for binary hunt". Edit post offers the name on every post, posts from before deploy B included: the name lives on the row and touches no list.

### 4. A side holds its own objekts or follows a list

No new storage: a followed side is a shelf list in the post's row, as on every post from before deploy B. The composer's choice already carries a shelf slug for such posts and renders it by name with Edit list (Context). What is new is choosing one on a new post or a new side.

**Side states.** Unstarted (no list), Own (a post-only list, `trade-entries` decision 6a), Follows (a shelf list).

| From → to | On a post not yet posted | On Edit post of a posted post |
| --- | --- | --- |
| Unstarted → Follows | Follow a list… picks a list; nothing is written | same |
| Own → Follows | asks "Remove Has?" with its counts when it holds any, then deletes the own list at once (`useDropSide`) | asks the same; Save deletes the own list (`savePost`'s drop, `post.ts:68-70`, `:136-140`) |
| Follows → Own | Stop following asks: **Keep a copy** starts an own side (`trade.startSide`) and copies the list into it (`list.copyInto`), or **Start empty**; the list is untouched | same; Save takes the list off Trade and out of the post, and it stays on `/list` |
| Follows → Follows another list | Follow a list… again; nothing is written | Save takes the old list out of the post, as Edit post drops a list today |
| A kind or Also swap change dropping a followed side | no question: nothing is deleted | Save takes the list out of the post |

- `startedDrops` counts a slot whose slug changes, not only one that empties, so Own → Follows asks first (`composer-choice.ts:45-50`). Its test gains the case.
- **Follow a list…** opens `FollowListDialog`, built on `CopyIntoDialog`'s shape (`composer/copy-into-dialog.tsx`): the viewer's shelf lists of the side's type (`useShelfLists`, `have` for Has, `sale` for Selling, `want` for Wants). `followChoices` (pure, `composer/follow-choices.ts`) marks each one through `rowBlock`: a have or sale list with no Cosmo profile, a list on Trade in another post, and a list whose pair partner is on Trade in another post are disabled with the reason; a list whose earlier post is off Trade says posting brings it back (Decision 5). The other post is named by `postTitle`, read from `trade.myPosts` by its anchor slug.
- **A list in another post stays refused**, as `planPost` refuses it. A Move here action would change two posts in one save, and the owner can take the other post off Trade first.
- **A followed side is the list.** Add objekts, prices, ratios, rules and Copy from a list… on it change the list, as on an existing post's side today; Add objekts says so when the list is on Trade (`trade-entries` Add objekts on Edit post).
- **`with` names an own side only.** `withSlugOf(choice, lists, replaces)` (pure, in `side-draft.ts`) is the slug of the page's first post-only side, else Edit post's anchor, else none. Today a new post whose Has follows "spares" would start Wants with `with` = "spares", and two composer tabs following "spares" would share one Wants list, since `startSide` returns the group's existing list of that role (`side.ts:43-47`).
- **Description.** The field shows while the post's lead side is its own; while the lead follows a list, a note says the post shows that list's description and Edit list changes it. `savePost` would drop a typed text for a shelf lead and still clear the own want list's text (Context), so the composer sends none then.
- **Pairs.** A followed list may be paired with another shelf list. `planPost` already refuses a split without `unpair`, and the settings column shows the unpair prompt for any post (`settings.tsx:53-71`), so a new post asks as Edit post does.
- **Drafts.** Follows are page state until Post: a draft is post-only lists only (`trade-entries` decision 6b). Leaving asks; the dialog says the followed lists are not kept with the draft, or, when no side is the post's own, that nothing is saved.
- **Leaving.** `picksChanged` (`link.ts:93-107`) also counts a typed name and description, which the `trade-entries` spec already requires for the description and the code misses (`page.tsx:102`).

### 5. One row per list, and posts brought back

What keeps a list in one post: `planPost` refuses a list on Trade in another post, and the planner gives a list at most one row, re-using the row it led (Context). Drift check 2 watches production. So a followed list on Trade elsewhere is refused (Decision 4), and a followed list whose earlier post is off Trade lands in that row: the post comes back with its id, label, name and the hides others set on it, as Post again does.

| Option | Cost |
| --- | --- |
| **Bring the earlier post back** | a post taken off long ago returns under its old label; the Follow dialog says so first |
| A new row beside the old one | `newPost` puts a list in two rows; drift check 2 fails and `planPost`'s refusal stops being exact |
| Refuse such a list | blocks the user's main case, a list whose earlier post they took off |

A deleted post never comes back: Delete post deletes its row (Decision 7).

### 6. The way in: `resolveStart` keeps the viewer's shelf lists

`resolveStart` keeps a side's slug for any list of the viewer's of that type, shelf or post-only (`link.ts:66-76`); `planPost` and `followChoices` still judge it. Three ways in need it: Post again of a post off Trade that follows a list (Decision 7), Post this list on a list page (Decision 10), and a Post it link from before deploy B, which now opens following its list instead of empty. `trade-entries` decision 6h chose empty because the composer could not hold a shelf list then.

### 7. Delete post, Take off Trade and Not on Trade

| Post | Take off Trade | Delete post |
| --- | --- | --- |
| Every side its own | kept, listed under Not on Trade (today) | deletes the post, its objekts and rules (today) |
| Own and followed sides | same | deletes the post and its own sides; the followed list leaves Trade and stays on `/list` |
| Every side followed, posts from before deploy B included | same, now listed under Not on Trade | deletes the post; its lists stay on `/list`, no longer paired by it |

- **`PostChange.ended`** (`lib/trade-post-rows.ts:301-312`): a row the write ends. `planPostChange` deletes it and plans its lists that are not `removed` as off Trade with no partner and no row: they leave `ledBefore` (`:98`), so `planPostRows` gives them none. Its hides go with it (`post_id` cascade), offers keep `post_list_id` for their Offer on line (`packages/db/AGENTS.md`, Trade posts), and its number never returns. Tested in `trade-post-rows.test.ts`; the model test, which replays the build before, never sends it.
- **`deletePost { slug }`** takes any list of a post, or a draft's post-only list: in a row, `lockPosts`, `writePosts({ removed: <its post-only lists>, ended: row })`, then deletes those lists; in no row, as today. `trade_post_not_post_only` is no longer thrown and stays in `TRADE_POST_REFUSALS` for open tabs.
- **Not on Trade** lists every post whose sides are all off Trade (Open Question 5), besides drafts. `trade.myDrafts` reads the viewer's rows with both sides off and their lists, beside the post-only lists in no row; `notPostedOf` builds an item per row, its sides marked `follows` with the list's name, and `name`. Post again opens the composer on the post's kind and lists (Decision 6), and posting brings back the same row.
- Edit post's header and Your posts' menu offer Delete post on every post; its dialog says what stays.

### 8. API and open tabs

`GET /api/v1/trade/people` posts gain `name` (string or null, documented). Breaking changes: **none**. No field is removed, renamed or retyped; a post-only side's `list.name` stays its label.

| `/rpc` | Change | An open tab after the deploy |
| --- | --- | --- |
| `trade.savePost` | input gains optional `name` | sends none, which keeps the stored name |
| `trade.myPosts`, chat post card views | output gains `name` (card views default it to null, as `number`, `schemas/chat.ts:303-305`) | ignores it |
| `trade.myDrafts` | items gain `name`, `follows` per side, and rows holding shelf lists | lists them by kind and counts; its Delete post calls `deletePost` with the first side's slug, which now deletes the post and keeps a shelf list |
| `trade.deletePost` | any post | an older tab offers it only where every list is post-only, as before |
| `moderation.report` | snapshot gains `name` | none |

### 9. A reported post keeps its name

`reportPostSchema` (`schemas/moderation.ts:171-187`) gains `name: z.string().nullable().default(null)`, so snapshots stored before parse; `postSnapshot` (`lib/report-post.ts:47-70`) takes it from the row. The console shows it beside the reported lists.

### 10. Post this list on a list page

The Trade line of a have, want or sale list in no post (`features/trade/trade-line.tsx`) offers Post this list, which opens the composer through `startForList` with the list followed on its side, its pair partner too (Open Question 7). Creating a list still offers no Post it. Deploy B of `trade-entries` dropped this because a post could not hold a shelf list; follow brings the reason back.

### 11. Strings

New keys, `en` / `ko` / `ja`. The Discord format, the CSV export and the changelog stay English and are untouched.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `trade_composer_name_label` | Post name (optional) | 게시물 이름(선택) | 投稿名（任意） |
| `trade_composer_name_hint` | Shown to everyone with the post's number. Up to 60 characters. | 게시물 번호와 함께 모두에게 표시됩니다. 최대 60자입니다. | 投稿番号と一緒に全員に表示されます。60文字までです。 |
| `trade_composer_follow` | Follow a list… | 목록 따르기… | リストに連動… |
| `trade_composer_follow_title` | Follow a list | 목록 따르기 | リストに連動 |
| `trade_composer_follow_desc` | This side shows the list as it changes. Objekts you add to the list or remove from it change the post too. | 이 쪽에는 목록이 바뀌는 그대로 표시됩니다. 목록에 추가하거나 뺀 오브젝트는 게시물에도 반영됩니다. | この側にはリストの変更がそのまま表示されます。リストに追加・削除したObjektは投稿にも反映されます。 |
| `trade_composer_follow_none` | You have no list that can go on this side. | 이 쪽에 쓸 수 있는 목록이 없습니다. | この側に使えるリストがありません。 |
| `trade_composer_follow_in_post` | On Trade in your post {post} | 내 게시물 {post}에서 거래 중 | あなたの投稿{post}で取引中 |
| `trade_composer_follow_partner_in_post` | Paired with {list}, on Trade in your post {post} | {list} 목록과 짝지어져 내 게시물 {post}에서 거래 중 | {list}とペアで、あなたの投稿{post}で取引中 |
| `trade_composer_follow_brings_back` | Was your post {post}. Posting brings it back. | 내 게시물 {post}이었습니다. 올리면 다시 돌아옵니다. | あなたの投稿{post}でした。投稿すると元に戻ります。 |
| `trade_composer_follows` | Follows {list} | {list} 목록을 따름 | {list}に連動 |
| `trade_composer_stop_follow` | Stop following | 따르기 중지 | 連動をやめる |
| `trade_composer_stop_follow_title` | Stop following {list}? | {list} 목록 따르기를 중지할까요? | {list}との連動をやめますか？ |
| `trade_composer_stop_follow_desc` | Keep a copy of what it holds now on this side, or start the side empty. The list stays as it is. | 지금 담긴 오브젝트를 이 쪽에 복사해 두거나 빈 쪽으로 시작할 수 있습니다. 목록은 그대로 남습니다. | 今の内容をこの側にコピーして残すか、空の状態から始められます。リストはそのまま残ります。 |
| `trade_composer_stop_follow_copy` | Keep a copy | 복사해 두기 | コピーを残す |
| `trade_composer_stop_follow_empty` | Start empty | 비워서 시작 | 空にする |
| `trade_composer_description_follows` | The post shows the description of {list}, which its lead side follows. Change it with Edit list. | 게시물에는 첫 번째 쪽이 따르는 {list} 목록의 설명이 표시됩니다. 목록 편집에서 바꿀 수 있습니다. | 投稿には、最初の側が連動している{list}の説明が表示されます。リストを編集から変更できます。 |
| `trade_composer_discard_desc_draft_follow` | This post isn't on Trade yet. Its own objekts and rules stay in Your posts, but the lists it follows aren't kept. | 이 게시물은 아직 거래에 올라가지 않았습니다. 직접 추가한 오브젝트와 규칙은 내 게시물에 남지만, 따르는 목록은 남지 않습니다. | この投稿はまだ取引に出ていません。追加したObjektとルールはあなたの投稿に残りますが、連動するリストは残りません。 |
| `trade_composer_discard_desc_follow_only` | This post isn't on Trade yet, and nothing of it is saved. Your lists stay as they are. | 이 게시물은 아직 거래에 올라가지 않았고 저장된 내용이 없습니다. 목록은 그대로 남습니다. | この投稿はまだ取引に出ておらず、何も保存されていません。リストはそのまま残ります。 |
| `trade_delete_post_desc_follows` | Its own objekts and rules are deleted with it. The lists it follows stay in your lists. This can't be undone. | 직접 추가한 오브젝트와 규칙은 함께 삭제됩니다. 따르는 목록은 내 목록에 남습니다. 되돌릴 수 없습니다. | 追加したObjektとルールも一緒に削除されます。連動するリストはあなたのリストに残ります。元に戻せません。 |
| `trade_delete_post_desc_lists_only` | The post leaves Trade and Your posts. Its lists stay in your lists. This can't be undone. | 게시물이 거래와 내 게시물에서 사라집니다. 목록은 내 목록에 남습니다. 되돌릴 수 없습니다. | 投稿は取引とあなたの投稿から消えます。リストはあなたのリストに残ります。元に戻せません。 |
| `trade_line_post_this` | Post this list | 이 목록 올리기 | このリストを投稿 |
| `trade_line_follow_hint` | Posting it follows the list: what you add to it shows on Trade. | 올리면 게시물이 이 목록을 따릅니다. 추가한 내용이 거래에 표시됩니다. | 投稿するとこのリストに連動します。追加した内容は取引に表示されます。 |

`trade_line_copy_hint` stays for an unbound list's line. `trade_composer_lists_prompt` keeps its text.

## Order against open changes

- **`trade-entries`** stays open until its task 3.18. Archive it before this change: six deltas here modify requirements it adds (`openspec validate` reports that archive would refuse them until then).
- **`post-offer-rules`** (deploy A on `post-offer-rules-a`, `c74fdc71`; B edits the composer preview and `savePost`, C drops two `user` columns in a migrate run of its own). Its B ships first (owner, 2026-12-02); this change rebases on it. Its item "Open to other offers" lives on the row, so a followed Wants carries it as an own one does; both add an optional field to `savePost` beside `description`. This change's migration never shares a migrate run with its C.
- **`whole-post-ratio`** adds columns to `trade_post`. Whichever migration is generated second is generated again on top of the other's snapshot, never merged by hand. A whole post whose Has follows a list sells the list as it stands at each offer: that change's spec says so when it lands second.
- **`slim-list-entries`** edits the composer preview's reads; whichever lands second rebases. Follow adds no preview read.

## Deploy plan

| # | Migration | Web | Worker | Visible | Rollback floor | Gate before the next |
| --- | --- | --- | --- | --- | --- | --- |
| A | `trade_post_name`: `lock_timeout` 3 s, `ADD COLUMN name text`, the CHECK | the name: `savePost`, the reads, the composer field, `PostTitle`, chat cards, report snapshots, `/api/v1` | none | yes | the previous web: it never reads or writes `name`, its inserts leave it null, and a name stays stored and unshown | the owner names one post; read-only, the row holds it and `/api/v1/trade/people` returns it |
| B | none | follow, `resolveStart`, `with`, `startedDrops`, `PostChange.ended`, Delete post on every post, Not on Trade for every post off Trade, Post this list | none | yes | deploy A web: it shows a post with a followed side correctly (sides are judged one by one), but lists only posts whose lists are all post-only under Not on Trade, and offers Delete post only there | the owner's production check (task 3.13) |

The migration adds a nullable column with no default and a CHECK over about 2,000 rows: milliseconds under `ACCESS EXCLUSIVE` on `trade_post`. On a lock wait it fails after 3 s and rolls back, as `trade_post_open_to_offers` does; rerun at a quiet time.

**Production reads**, each run only with the owner's approval (tasks 1.1, 2.12, 3.13): the pending migrations before deploy A; after it, the column and its CHECK present and every `name` null; before deploy B, the number of posts off Trade by kind of side (all own, mixed, all followed) and by last change, which sizes Open Question 5; after it, the owner's proof rows. No hot read changes shape: the feed reads `name` from rows it already fetches by id, and `trade.myDrafts` runs for one viewer on Browse.

## Risks / Trade-offs

- **Unnamed posts look the same as today.** The name is optional; the problem stays for an owner who never names. → The composer shows the field above the sides, not tucked away.
- **A post comes back under an old label** when a followed list's earlier post was taken off. → The Follow dialog says so before the pick (Decision 5).
- **A followed list changes the post silently.** Removing an objekt from the list removes it from Trade. → That is the owner's decision; Add objekts on a followed side says the list is on Trade, and Your posts says "Follows your lists".
- **Not on Trade grows** with every post ever taken off, older ones included. → Each has Delete post, which keeps lists; Open Question 5 gives the narrower way.
- **Delete post unpairs** two shelf lists of an older post. → The dialog says the lists stay; a pair only exists through a row now.
- **Draft follows are lost on leaving.** → The leave dialog says so.
- **Old composer tabs** keep working: `savePost`'s input only gains an optional field; such a tab cannot follow and does not send `name`.
- **The label test stays by name**: a shelf list named exactly like its post's label reads as post-only (`trade-entries` Risks).

## Open Questions

Answered by the owner 2026-12-05: every question as recommended. The specs and tasks are written for those answers.

1. **Does a named post still show its label?** (a) Name, then the label, muted; label alone when unnamed. (b) A named post hides its label wherever a viewer reads it: post blocks, Your posts, chat cards, the menu's accessible name, the sheet title ("Have · Spare SeoYeons"); storage, `number` and the label in list names (Offer on, alerts) stay. **Recommend (a)**, for the reasons in Decision 2. Switching is `LABEL_WITH_NAME` and the scenarios that show both. **Answered 2026-12-05: as recommended.**
2. **How long may a name be?** **Recommend 60 characters**: twice the user's example, short enough for one line on a phone beside the tags. List names allow 256. **Answered 2026-12-05: as recommended.**
3. **Stop following: what is the default?** (a) Ask, Keep a copy first. (b) Always start empty. (c) Always keep a copy. **Recommend (a)**: the side keeps showing what it showed, and an owner who wants it empty says so. **Answered 2026-12-05: as recommended.**
4. **Should the name reach the surfaces that name a post through its lists?** Offer on, offer notifications, Compare with, the give side, Market marks. **Recommend a later change**: each reads a list's name through its own path (`docs/offers.md`), and the label they show today stays true. **Answered 2026-12-05: as recommended.**
5. **Which posts off Trade does Your posts list?** (a) Every post off Trade, older ones included, each with Post again and Delete post. (b) Only posts holding an own side or a name: an unnamed post that follows lists on both sides disappears when taken off, since storage cannot tell it from an older post. **Recommend (a)**, after the production count; it replaces `trade-entries` Open Question 9's answer, which predates follow. **Answered 2026-12-05: as recommended.**
6. **May a post made before deploy B be deleted as a post?** **Recommend yes**: Delete post never deletes a list, so it is the safe way to clear an old post; today such a post can only be taken off. **Answered 2026-12-05: as recommended.**
7. **Does Post this list return on list pages?** **Recommend yes**, on the Trade line of a list in no post, opening the composer following it; not after creating a list. **Answered 2026-12-05: as recommended.**
8. **May a followed list bring its earlier post back?** **Recommend yes**, said in the Follow dialog (Decision 5). **Answered 2026-12-05: as recommended.**
9. **Is a list on Trade in another post refused, or moved?** **Recommend refused with its reason**, as before deploy B; moving would change two posts in one save. **Answered 2026-12-05: as recommended.**

## Production counts

Task 1.1, read on 2026-12-05 at about 01:20 UTC, plain `SELECT`s in a read-only transaction.

- **Migrations.** Production recorded 127 migrations, and `main` then held 127 folders, so none was pending. `post-offer-rules` deploy A has since run (`20261202051626_trade_post_open_to_offers`, migration 215, applied 2026-12-05 01:38 UTC), so `trade_post_name` is the only folder pending and runs alone.
- **Posts with both sides off Trade** (Open Question 5): 375 of 2,240 rows, of 194 owners; most owners have one and the largest has 11. By the newer of the two bumps:

  | Lists | Under 30 days | 30 to 90 days | Older | Never bumped |
  | --- | --- | --- | --- | --- |
  | All shelf | 312 | 27 | 1 | 23 |
  | All post-only | 11 | 0 | 0 | 0 |
  | Mixed | 1 | 0 | 0 | 0 |

  51 rows are older than 30 days or never bumped, so listing every post off Trade under Not on Trade (Open Question 5, as recommended) shows few posts their owners left long ago.

## Local proof (deploy A)

2026-12-05, worktree `post-name-and-list-follow` on `.env.local` (Postgres and Redis on `localhost`), as `localtest1`, dev server on port 3112.

- Migration `20261205014413_trade_post_name` applied locally; `db:generate` then reports no change; `\d trade_post` shows `name text` and `trade_post_name_length`. The local database also holds `open_to_offers` from `post-offer-rules-a`; neither `db:generate` nor `db:migrate` touched it.
- `bun run check` passes (27 of 27 tasks); `bun run build --filter=web` passes.
- New Swap (Wants only: `localtest1` has no Cosmo profile) named by pasting "Spare\nSeoYeons": the field held "Spare SeoYeons", Post stored it on row `#P-005`.
- Shown as tags, name, label on the post page, the person page and signed-out Browse; the ⋯ menu's accessible name read "More actions for the post Spare SeoYeons #P-005"; the Show all sheet title read "Want · Spare SeoYeons #P-005"; Your posts read "Swap · Spare SeoYeons #P-005"; taken off Trade, Not on Trade read the same, and Post again opened with the name filled and kept it (the request carried no `name`).
- Edit post showed the name; typing then Cancel asked "Leave without saving?", Discard kept the stored name; an untouched Save sent no `name` and kept it; a rename sent `"name":"Last SeoYeons"` and stored it; emptying the field sent `"name":null` and stored null, the post then reading `#P-005` alone.
- An older-style post (a shelf want list "lt1 binary hunt" posted through `trade.savePost` with no `name` or `description`, as an old tab sends it) took "Old binary" in Edit post: list, list name, `number` 6 and `lead_bumped_at` unchanged (the list's `updated_at` moved, as any Save of an existing post moves it through the Open to write).
- `trade.savePost` with no `name` kept the stored name; 61 characters were refused by the schema; 60 emoji were stored (`char_length` 60, 240 bytes).
- `GET /api/v1/trade/people?person=<id>` carried `name` on both posts; `GET /api/v1/spec.json` documents `posts[].name`.
- Drift script: every check 0 (the offer note's 28 are the pre-existing informational count).
- Not checked in the browser: For you (no local viewer matches the post; it draws the same `PostBlock`).
- Task 2.8, the same day on `main` at `10a00fca` with migration `20261205014413_trade_post_name`, with a second local account, Local Test 2 (given a fake linked address for the check, since chat refuses an account with none):
  - Chat: `localtest1` posted a Swap named "Spare SeoYeons" (`#P-005`); Local Test 2 sent its post card. The card read "Local Test 1's trade post `#P-005`" with "Spare SeoYeons" on its own line under it. After `localtest1` renamed the post "Last SeoYeons", a reload of the thread showed "Last SeoYeons" on both accounts' cards.
  - Console: Local Test 2 reported the post while it was named "Last SeoYeons", then `localtest1` renamed it "Spares". As moderator, `localtest1`'s console showed the reported post as "Trade post · WTT · Last SeoYeons · #P-005 · Still posted": the name kept from the report, beside the post's list.
- Restored after the first pass: `localtest1`'s two lists, their entries and rows deleted, the temporary `user_address` row (a fake address, for a handle) deleted, `trade_post_number.last` set back to 4; the browser session signed out and its contexts closed.
- Restored after the 2.8 pass: the report, the conversation (its members and message cascade), `localtest1`'s list, its entries and row, Local Test 2's fake address, and `trade_post_number.last` back to 4; both accounts signed out and their contexts closed. The Local Test 2 user and its credential row stay.

## Deploy A as built

Where deploy A differs from the Decisions and tasks above, after the build and an independent review on 2026-12-05. The Decisions keep their text; this section wins where they disagree.

- **Length is 60 code points**, not UTF-16 units: `postNameSchema` tests the name with a `u` regex, so 60 emoji pass, as the CHECK allows. The field has no `maxLength`, which counts UTF-16 units; `clipPostName` (`composer/post-name-input.ts`, tested) cuts typed text at 60 code points.
- **Cleaning.** Every control character and line separator becomes a space, so a form feed between two words does not join them. `HIDDEN_CHARS` and `INVISIBLE_ONLY` are both exported from `schemas/common/user-text.ts` and used: the second makes a name of only zero-width characters null.
- **Paste.** A text input drops pasted line breaks and joins the words, so the field handles paste itself through `pastePostName` (same module, tested): line breaks become spaces, and the pasted text is what gets cut to fit.
- **`trade.myDrafts` carries `name` in deploy A**, not B: Not on Trade shows it and Post again fills the field from it.
- **`postSnapshot`** takes the name as a fourth parameter, after the optional `postId`.
- **Colour.** `PostTitle` draws the name in `text-foreground`: it sits in a strip heading tinted by list type and would otherwise take that tint.
- **Chat cards** draw the name on a line of its own from `postTitle`, not through `PostTitle`.
- **`savePost`** reads the row, then updates `name`, in two statements; task 2.3 asked for one. Left as built: the read is shared with the description write.
- **Not flagged on rename.** The mod console's "changed since" line compares tags and lists only.

Carried to deploy B (task 3.0): the composer shows a stored name but sends `name` only once typed, so the name survives only while the post's row does. Follow can make `planPostRows` keep an older row of the followed list and delete the named one (`trade-post-rows.ts:120-133`), which would drop a name the field still showed.

## As built

### Deploy A on production (task 2.12, 2026-12-05)

Main was pushed at `75343a3b`. The owner ran the migrate and pulled web. Read on production at 01:59 UTC, plain `SELECT`s in a read-only transaction:

- `20261205014413_trade_post_name` is recorded as migration 216, applied 2026-12-05 01:57:31 UTC, alone in its run.
- `trade_post.name` exists (`text`, nullable), and so does `trade_post_name_length` with the expected definition.
- 2,246 rows, none with a name.
- The live `/api/v1/spec.json` documents `posts[].name`, so the web serving production is deploy A or later.
- The drift script reads "in step" with 0 drift on every check; its informational line still lists 28 offers on a list that leads a row, with no post id.

Still owed: the owner names one post, then a read-only check that the row and `/api/v1/trade/people` show it. Task 2.12 stays unticked until then.

### Deploy B as built (2026-12-07, uncommitted in this worktree)

Built at `77ce2d61` (main, with `post-offer-rules` deploy B). No migration, and no `.input()` changed: `savePost` already took `name` in deploy A, and `deletePost { slug }` keeps its shape. `bun run check` passes (27 of 27 tasks) and `bun run build --filter=web` passes. Nothing was run against a database or in a browser; 3.12 and 3.13 stay open, and the browser steps of 3.7 to 3.10 fold into 3.12.

Per task:

- **3.0** `nameToSend` (`composer/link.ts`, tested): typed text always goes; otherwise nothing, unless the save is not Edit post and its picks differ from the lists of the row whose name the field shows, when that shown name goes (null for an unnamed row). Edit post never sends an untyped name: `planPostRows` hands the edited row to the new lead, and every case where it deletes a row in a merge keeps the edited one. The shown row is Post again's (or Continue's) item, held in state once read (a render-time `setState`), since dropping a side of Post again deletes that list at once and can end the row before Post; for a new post, it is the off-Trade post a picked followed list brings back, so the field shows "Store run" before Post and the brought-back row keeps it.
- **3.1** `PostChange.ended`: `componentOf` puts the row in the main component; `planPostChange` plans the component without it (so its lists leave `ledBefore` and no hide moves from it), unpairs and turns off its lists that are not `removed`, then adds its id to the deletes. Five tests, including an off-Trade pair with no intents and a row whose lists are all removed. The model test still sends no `ended`.
- **3.2** `deletePost`: in a row, `writePosts({ removed: own, ended, sides: followed off })`, then the own lists are deleted; the followed lists join the ids for `touchList` (their `discoverable` can change with no pairing change). A shelf list in no row is NOT_FOUND.
- **3.3** `trade.myDrafts` reads post-only lists in no row and every list of a row with both sides off (one `CASE` in the same statement), with `l.name` and `post_only`; `DraftRow` gains `listName` and `postOnly` and loses `allPostOnly`; sides carry `follows` and `listName`. A shelf list in no row is never a draft.
- **3.4** As specified; the test "drops an edit that names none of the viewer's posts" now keeps `have: "spares"`, a shelf list of the viewer's.
- **3.5** As specified.
- **3.6** As specified, plus a third block, `partner_in_post` with the partner's name, told apart from `in_post` by whether the list itself is in a post on Trade, since `rowBlock` returns one shape for both.
- **3.7** Follow a list… on an unstarted side (a button) and on a started side (an icon button beside Copy), Stop following on a followed side beside Edit list, the two dialogs held once in `ComposerPreview` as `CopyIntoDialog` is. Focus returns to the opener, else the side's Add tile, else its first enabled button (`data-side`).
- **3.8**, **3.9**, **3.10**, **3.11**, **3.14**: as specified.

Departures:

- **The Follow dialog confirms with a button** ("Follow a list"), where 3.7 said picking calls `onFollow`: a radio group moves its selection on every arrow key, so following on change would follow each list a keyboard user passes. It uses `DialogPanel` for its scroll, not `FadeScrollArea`, per `apps/web/AGENTS.md` (a scroller inside a dialog panel).
- **Keep a copy takes the followed list's profile, currency, Hide serials and Remove objekts I get**, through `SideStart.input(role, settings)`, not the side's page draft: a copy into another profile would carry only what that profile holds, and a sale side cannot start without a currency. If the copy fails, the side still takes its new, empty own list, so no stray draft is left; a toast says the copy failed.
- **"Open to other offers" on a new post** seeds from the row the post lands on (`keptRow`, see Review fixes), not from the lead alone, so the item and the name come from one post. A new post still always sends `openToOffers`, so the saved row holds what the preview showed whichever row survives.
- **The description note shows on Edit post of an older post whose lead follows a list**, where before deploy B nothing showed: 3.8's rule is the lead slot, whatever the post's age.
- `trade_line_copy_hint` is no longer used (the unbound list's line keeps `trade_line_needs_profile`); the key stays in the three message files.

Not verified, owed to 3.12 (needs a browser and local rows):

- Every flow in 3.12's list, and the drift script after each.
- That React Compiler keeps `ComposerPage` compiled with the render-time `setState` of the held Post again row (the build passed; the compiler skips a component it cannot handle rather than fail).
- Post again of a mixed post whose own side the viewer replaces by following a list: the dropped own list is deleted at once (as before deploy B), which can end the row, and the post then lands on a new row with a new number; the held name goes with it.
- Following a list whose earlier off-Trade post was paired with a post-only list, on a Swap whose other side is the new post's own: the composer asks to unpair, and after Post the old post-only list sits in no row, so Your posts lists it as Not posted yet. Delete post clears it. Left as is: the spec says the other side comes back "unless the composer replaces it", and deleting it unasked would delete objekts.
- A new post whose every side follows a list, opened from Post again of an off-Trade post: the leave dialog says nothing of it is saved, while the post itself stays under Not on Trade.

#### Review fixes (2026-12-07)

Six review findings and one string, fixed in this worktree, uncommitted. No migration and no `.input()` change: `PostChange.freed` is internal to `writePosts`, and the web sends the same fields as before. An older tab's Save is unchanged in shape; its Edit post that drops a shelf list now leaves that list in no row too (below), which no drift check reads as wrong. `bun run check` (27 of 27) and `bun run build --filter=web` pass.

- **1, 4, 5. Name and offer item from the row the server keeps.** `composer/kept-row.ts` (tested, `kept-row.test.ts`) replaces 3.0's `nameToSend` in `link.ts` and the page's `source` latch. `keptRow(rows, picks, pairKept)` predicts the off-Trade row a new post lands on: the row the lead (sale, else have, else want) leads; else, for a lead in no row, the row the picked want list leads; else, for a want list posted alone whose pair is kept (`keepsPair` and no `unpair`), the row it is the want side of; else none (a new row). `shownRow` adds Post again's held row, used only once it has ended (a dropped side took it out of `trade.myDrafts`), and only then is its name sent. The name field and the Want item both read the shown row, and an untyped name is sent only to a row that is new, so it never overwrites or clears another row's name. Follow a list…'s "was your post" line shows only when `keptRow` with that list in the role returns that post, and never on Edit post, where the post keeps its own row. Two planner tests in `trade-post-rows.test.ts` pin the cases the rule predicts (a have in no row with a want that leads an off-Trade row lands on that row; a want taken out of an off-Trade pair is a new row and the pair's row stays). Finding 5 was real: replacing the followed side on Post again unpaired it from the held row, which stayed with its have list, and the held name went to the new row.
- **2. Edit post sends `openToOffers` when the picked lists changed** (have, sale or want differs from where the page opened), as well as when the item changed. The smallest fix: the lead's intent wins the planner's merge, so the saved row holds what the preview shows, with no client copy of the merge rule. An unchanged Edit post still sends nothing and keeps a value changed in another tab.
- **3. A shelf list an Edit post stops following gets no row.** `PostChange.freed` (and a `freed` set passed to `planPostRows`, kept out of `ledBefore`): `trade.savePost` fills it with the edited row's shelf lists in `plan.off`, and the main component plans them unpaired and off Trade, as `ended` does for Delete post. This covers Stop following, following another list, and Swap to Buy that drops a followed lead. Three tests; one also shows that the same write without `freed` still inserts a row. The model test sends no `freed`, so the old rules it compares against are unchanged. Drift: a freed list is off Trade in no row, which checks 1 and 5 accept, and no check requires a list to keep a row it led.
- **6. `withSlugOf` takes Edit post's anchor only when it is post-only**, so an all-followed post's Keep a copy starts a draft of its own rather than one grouped under a shelf list. Test updated.
- **ko `trade_composer_follow_brings_back`** reads "이 목록은 내 게시물 {post}에 있었습니다. 올리면 그 게시물이 다시 돌아옵니다.", so no particle follows the placeholder.

Docs: `packages/db/AGENTS.md` and `packages/api/docs/trade.md` now say a post-only list keeps its row when an edit drops it, and a freed shelf list does not.

Browser scenarios added to 3.12's list:

- Continue a draft, then Follow a list that led a named off-Trade post: the field shows that post's name and Want item, and after Post that row keeps both.
- Two followed lists from two named off-Trade posts: the lead's post's name and item show and are kept.
- Post again of a named pair, replacing its followed have list: the name field starts empty, and the old post keeps its name.
- Edit post following a list whose old row has "Open to other offers" off, with the edited post's item on: the saved post shows it on.
- Stop following (and Follow another list) on an edited post's lead side: no new post number, nothing new under Not on Trade, and drift stays clean.
- Keep a copy on an Edit post whose every side follows a list: the copy's draft is not grouped with any shelf list.

### Local proof of deploy B (task 3.12)

2026-12-07, uncommitted deploy B in this worktree (HEAD `77ce2d61`), dev server on port 3200 with `.env.local` (local `prodcopy`, 2,099 `trade_post` rows; the drift script read 2,099, so it ran against the local database), as Local Test 1 (T1) in an isolated browser context, signed in through the login form after hydration. T1 was linked by SQL to an unlinked `user_address` row holding 55 objekts. Every list, objekt entry, rule, price and post was made through the app. No code was changed. After every write the drift script read 0 on checks 1 to 8 (its informational line kept the copy's 28 offers).

Scenarios, each read back from `trade_post`, `lists`, `list_entries`, `list_rule` and `trade_post_number`:

- **Has follows a shelf list, Wants own with a rule.** One row `#P-005`: lead the shelf have list, want a post-only list renamed `#P-005`, `trade_post_number.last` 4 → 5. An objekt added to the shelf list (collection grid › Add to list, the way the list page says to add) showed on the post after a reload.
- **Two tabs following one list each start Wants.** Two post-only want lists, `created_at` 06:54:00.504 and 06:54:36.603, neither equal to the shelf list's.
- **Follow over an own side.** On a continued draft, following a list over the own Want asked "Remove Want? Deletes its objekts (0) and rules (1)", and Remove deleted the draft list at once. On Edit post it asked the same, the list stayed until Save, and Save deleted it; the row then held two shelf lists.
- **Leave dialogs.** Own and followed sides: "…Its own objekts and rules stay in Your posts, but the lists it follows aren't kept." Only followed sides: "…nothing of it is saved. Your lists stay as they are." Discard kept the draft list.
- **Description.** While the lead followed a list, the field was replaced by "The post shows the description of …"; once the lead was own (Start empty), the field came back.
- **A list on Trade in another post.** Disabled in Follow a list with "On Trade in your post #P-005", and with a named post "On Trade in your post Spare run #P-007".
- **Take off Trade, Post again (both sides followed).** Not on Trade listed "Extra run… Follows lt1 extras · Follows lt1 hunt · Takes only what's on Want"; Post again kept row 1002825, number 6, name and the closed item.
- **Edit post following a list whose off-Trade post was closed.** `#P-005` (open) followed on its lead a list whose post `#P-006` was off Trade and closed. The composer showed the item on and no "was your post" line; it asked to unpair (that list was paired), then Save stored `open_to_offers` true on `#P-005`'s row. The dropped shelf have list was off Trade in no row; no new number.
- **Stop following, Keep a copy, Save** on an Edit post whose sides all followed lists: the copy was a new post-only list (`created_at` 07:03:19, not grouped with a shelf list), focus went to Add objekts to Have, and after Save the row was led by the copy, renamed `#P-005`; the old list was off Trade in no row, `last` unchanged. **Stop following, Start empty, Save** on another post: the list was freed the same way and the row was re-led by its want list.
- **Continue a draft, then follow a list from a named off-Trade post.** The dialog said "Was your post Spare run #P-007. Posting brings it back."; the field filled with "Spare run" and the item showed off, as that post had it. After Post (with the unpair prompt), row 1002826 kept number 7, "Spare run" and `open_to_offers` false, now holding the draft's want list.
- **Post again, then follow a list from a different off-Trade post.** `#P-007` taken off and posted again with its Has replaced by a list from `#P-008` ("Extra run", open): the field changed to "Extra run" and the item to on. After Post, `#P-008` held that list and the want list, named "Extra run"; `#P-007` stayed off Trade with its own list, still "Spare run". No name moved.
- **Post again replacing the followed side with a list in no post.** The field started empty after the follow. Post made `#P-009` with no name; `#P-008` kept "Extra run".
- **Two followed lists from two named off-Trade posts** (`#P-007` "Spare run", closed; `#P-010` "Hunt run", open). The field showed "Spare run" and the item showed off. The kept row `#P-007` held both lists, with `open_to_offers` false.
- **A followed list brings its post back on a new post.** Following the list of off-Trade `#P-008` alone: the dialog said so, the field showed "Extra run", and Post brought back row 1002827, number 8 and its name.
- **Delete post, mixed** (own have, shelf want with a rule): dialog "Its own objekts and rules are deleted with it. The lists it follows stay in your lists." The row and the post-only list went. The shelf list kept its 2 objekts and rule 1220 (192 entries), off Trade, in no row.
- **Delete post, all shelf** (have plus want with a rule; then sale with a price of 7 plus want): dialog "The post leaves Trade and Your posts. Its lists stay in your lists." The row went. Every list kept its entries, the rule and the price, plus `takes_swaps` and its currency, each off Trade and in no row.
- **Following a deleted post's list again** (through Post this list) gave a new number, 11, not 7.
- **Post this list** on a have list's Edit list opened the composer following it (`have=<slug>`). On a sale list it opened Sell, following the list, with Also open to swaps ticked (`alsoSwap=true`); posted with a followed want list and the name "Sale run", it stored `takes_swaps` true.
- **Draft, all own:** Delete post read "Its objekts and rules are deleted with it." and deleted the list.
- **Post again of a mixed post whose own lead is replaced by a followed list** (the case listed as not verified above). Remove deleted the own have list at once, and its row went with it. The field kept "Mixed run", and Post made a new row, `#P-014`, holding that name. Only one row held the name.
- **Follow on each kind:** Swap Has and Want, Sell's sale side and Want, Buy's Want.

React Compiler: the repo has no build-time report of compiler bailouts. `vite.config.ts` runs `reactCompilerPreset()` through `@rolldown/plugin-babel`, which skips a component it cannot compile without failing, and oxlint's `react/set-state-in-effect` and `react/refs` are the only gate. Running `babel-plugin-react-compiler` with a `logger` over the changed components gave `CompileSuccess` for `ComposerPage`, with its guarded render-time `setHeld`, and for every component in `preview.tsx`, `follow-list-dialog.tsx`, `stop-follow-dialog.tsx`, `settings.tsx`, `side-settings.tsx`, `my-posts.tsx`, `delete-post-dialog.tsx` and `trade-line.tsx`. A control file that calls `setState` unconditionally in render gave `CompileError`, so the logger does catch a bailout.

Defects: none found.

Not reached:

- The `partner_in_post` reason ("Paired with …, on Trade in your post …") needs a list off Trade whose partner is on Trade in another row, and the app made none. `follow-choices.test.ts` covers it.
- That a followed lead's Post or Save sends no `description` was not seen on the wire: the page's oRPC client keeps its own `fetch`, so a `window.fetch` wrapper saw nothing. No description was stored.

Seen, left for the owner (behaviour as built and specified, not a bug):

- A named off-Trade post can disappear with its name when its lists move into another post. Edit post that follows the lead of off-Trade `#P-006` ("Extras run") deleted `#P-006`: its want list was unpaired and holds no row, and no line on Edit post warns of it. A new post following the only list of `#P-010` ("Hunt run") as its want side merged it into the lead's post `#P-007` and deleted `#P-010`. The Follow dialog named only the lead's post. In both cases the name moved nowhere.
- Your posts lists a post whose own Has is empty and whose Want is led as "Swap" with only "Looking for". This comes from a Swap posted with an empty started Has, which Post allows; that behaviour predates this change.

Restore: T1's six `trade_post` rows were deleted through Delete post, and its seven lists (with entries, rules and the price) through Delete post and the list menu. `trade_post_number.last` was set back to 4. The `user_address` row was set back to unlinked, with its former `linked_at`, `is_default` false and its nickname. Visiting the profile by nickname had made the app ask Cosmo, insert a second `user_address` row for that nickname and clear this row's nickname; that inserted row was deleted. T1 was signed out through the app and the browser context closed. T2 was not used. Before and after: 2,099 `trade_post`, 9,996 `lists`, 1,193,291 `list_entries`, 3,140 linked `user_address`, 1 session in all (the owner's own), 0 for T1 and T2. No notification, hide or link event was written. The drift script read 2,099 rows, in step. No credential reached the dev-server log or a URL.
