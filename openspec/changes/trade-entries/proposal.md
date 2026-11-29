Step 1 of shipping Trade changes one by one from main (owner, 2026-11-28; design.md, Context): posts stop depending on lists. The `trade_entries` table this change is named after stays parked (design.md, Parked).

## Why

Making a Trade post means picking or creating a list per side, and a post is named by its lead list. The owner (2026-11-25): "drop creating a list in create post, also no need to name the post, simply auto generate like #P-001 etc." Then, the same day: build it on hidden post-only lists only, and park the `trade_entries` mirror, since moving objekts out of `list_entries` shows users nothing, costs four more deploys with production timing gates, and the rework needs another row shape anyway.

## What Changes

| Deploy | Ships | Visible | Worker |
| --- | --- | --- | --- |
| C1 | Drop `user.multi_post_asks` (retired, unread); drift docs reworded. Its own migrate run. | No | none |
| A | `lists.post_only`; a per-owner `trade_post.number` with its counter table, trigger and backfill; listings of a person's lists leave post-only lists out; the label formatters. | No | none |
| B | The composer without lists: pick a kind, fill each side with Add objekts, Copy from a list or rules, add an optional description, Post. A side's first edit makes its post-only list; Post names the post `#P-001`; existing posts show their label beside their name; drafts show in Your posts as "Not posted yet"; Delete post; list pages lose Post it, and a post-only list's page redirects. No migration. | Yes | none |

A post-only list is an ordinary `lists` row that backs one post's side, so every Trade, offer, alert, Market and drain reader works unchanged. Existing posts keep their lists and keep following them. Deploy A is live since 2026-11-29; tasks cover C1, A and B.

Cleanup: design.md (Cleanup) audits what the `trade_post` chain left. Only C1 is safe now; the offer slug fallbacks are partly live in today's web and need a change of their own.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

C1 and deploy A changed nothing visible; deploy B carries every delta (design.md, Specs):

- `web-trade-browse`: the composer without lists, labels, drafts, Delete post.
- `web-lists`: Post it removed; a post's own lists stay off list listings; a post-only list's page redirects.
- `api-openapi`: `posts[].number`; post-only lists stay out of the profile list reads.
- `web-chat`: a post card shows its post's label.
- `web-trade-near-matches`: the fix for a list in no post opens its list page.

## Routes

Deploy A: `user.currentUser` (lists gain `postOnly`), `GET /api/v1/profiles/{address}/lists`, `list.profilePreviews`, `GET /api/v1/lists/previews`; web `/list`, the My lists menu, Add to list, Discord format, chat attach, the Compare page. Deploy B: web `/trade/new`, `/trade` (Your posts), `/list/$slug`, post blocks, chat post cards; `/rpc` `trade.startSide`, `trade.deletePost`, `trade.myDrafts`, `list.copyInto`, `list.copyIntoPreview` (new), `trade.savePost` (optional `description`), `trade.myPosts`, `list.edit`; `GET /api/v1/trade/people` (`posts[].number`).

## Non-goals

- Objekts stored outside `list_entries`; post columns for settings; anything of `trade-rework`.
- Converting existing posts to post-only lists (Open Question 3).
- Post pages by id or number.

## Impact

- C1: `packages/db` migration `20261124163756_drop_multi_post_asks`; docs (done).
- A: `packages/db` (`schema.ts`, migration `post_only_lists`), `packages/api` (`services/list/read.ts`, `schemas/list.ts`, `schemas/trade-post.ts`, `lib/trade-sql.ts`), `apps/web` (eight list surfaces), docs.
- B: `packages/api` list and Trade services, schemas and routers; `apps/web` composer, Your posts, post blocks, chat post cards, list dialogs, `/list/$slug`; messages in `en`, `ko`, `ja`; docs. No migration or worker change.
- Related: `slim-list-entries` (open) also edits the composer.
