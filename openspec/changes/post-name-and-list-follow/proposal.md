Amends `trade-entries` (deploy B, the composer without lists, live since about 2026-12-02) with two owner decisions of 2026-12-05, made after a user's feedback of 2026-12-04.

## Why

- **Which post is which.** A post made in the composer reads "Swap `#P-022` Listed" in Your posts, while a post made before deploy B reads its list names ("Offering 10 - Have idntt Jump Up"). With 20 or more posts, the user cannot tell which one to edit. The owner reverses the 2026-11-25 "no need to name the post": a post may carry an optional name, public.
- **Lists that stay in step.** The user keeps objekts organised in lists. A post made before deploy B follows its lists live; a new one holds a copy, so every new objekt is added twice. The owner chose live follow over a manual "Update from list" button.

## What Changes

| Deploy | Ships | Migration |
| --- | --- | --- |
| A | **Post name.** Optional, up to 60 characters, typed in the composer, stored on the post, shown to everyone beside its `#P-001` label: post blocks, Your posts, chat post cards, reports. Any post can be named in Edit post, older posts included. | `trade_post.name` |
| B | **Follow a list.** A side holds its own objekts or follows one of the viewer's lists live. Stop following keeps a copy or starts empty; a list on Trade in another post cannot be followed. Delete post works on every post and never deletes a followed list. Your posts lists every post off Trade. A list's Trade line offers Post this list. | none |

A followed side is the list itself: what the owner adds to or removes from the list shows on Trade at once, and Add objekts or rules on that side change the list. Copy from a list… stays the one-time copy.

No **BREAKING** API change: `GET /api/v1/trade/people` posts gain `name`, null when unset (design.md Decision 8).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-browse`: the post name in the composer and on posts; Follow a list on a side; switching a side between its own objekts and a list; Delete post on any post; Not on Trade lists every post off Trade.
- `web-lists`: a list in no post can be posted by following it; its Trade line offers Post this list.
- `api-openapi`: feed posts carry `name`.
- `web-chat`: a post card shows its post's name.
- `web-moderation`: a report keeps the post's name.

## Routes

Web: `/trade/new`, `/trade` (Your posts), For you, `/trade/@<handle>` and its post pages, list pages (the Trade line), chat threads, the moderator console. `/rpc`: `trade.savePost` (optional `name`), `trade.myPosts`, `trade.myDrafts`, `trade.deletePost`, `trade.people`, `moderation.report`, chat post cards. `/api/v1`: `GET /trade/people`.

## Non-goals

- The manual "Update from list" model (the owner chose live follow).
- The name where a post is named by its lead list's name: Offer on, offer notifications, Compare with, the offer builder's give side, Market marks (design.md Open Question 4).
- The name in share previews (`og:title`).
- A description on `trade_post`: a post whose lead side follows a list shows that list's description.
- Anything of `trade-rework`.

## Impact

- `packages/db`: migration `trade_post_name`.
- `packages/api`: Trade post schemas, `savePost`, `deletePost`, the post reads and drafts, the row planner, chat cards, report snapshots; docs.
- `apps/web`: the composer, Your posts, post blocks, chat cards, the Trade line, the report console; `en`, `ko`, `ja` messages; docs.
- Related open changes: design.md, Order against open changes.
