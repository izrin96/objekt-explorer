# Proposal

## Why

A trade alert in the bell names a person and an objekt ("rin.trades has SeoYeon 204Z"), but activating it opens For you for the user's whole list, where that person may be one row among many. The owner wants the alert to open the other person's trade post where that is possible, so the user lands on the deal the alert is about.

The alert job already knows that post for every match, in both directions: it reads new entries only from sides of listed posts, so the source of a match is always the other person's post (design Context). The stored notification keeps none of it.

## What Changes

- A list alert whose matches all came from one post of one person opens that post's page, `/trade/@<handle>/<slug>`, in both "Someone has what you want" and "Someone wants what you have". The page shows that post outlined, with the user's matches ringed and first.
- A row with matches from two or more posts opens For you, as today.
- When the post has since left Trade, been deleted or gone idle, or the user and its owner have blocked or hidden each other, the row opens For you, as today. A post the user hid still opens, as its page shows it.
- The link follows the post, not its address at alert time: a new nickname or a new lead list still opens it.
- Alerts stored before the change keep opening For you.
- The label stays See matches. No copy changes in any locale.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-notifications`: adds "A list alert opens the other person's post" and "Alert post links stay current". After both sibling changes archive, "Alert reasons in the bell" and "Alerts sent before a list went quiet" follow (design Spec order).

## Routes

The bell on every page. The worker job `want-alerts`. `/rpc`:

- `notifications.list`: an alert's payload may carry `post`, the post id every match came from (`null` for several posts), and an alert item may carry `postPage` (`handle`, `slug`), read live, never stored. Both are optional; nothing is removed.

The post page `/trade/@<handle>/<slug>` and For you are unchanged. No `/api/v1` route changes.

## Non-goals

- A by-id post page (parked by the owner) or any change to the post page.
- Highlighting the alerted objekt beyond the existing rings (design Open Question 2).
- A See post label (design Open Question 1).
- Which matches alert, grouping, labels and settings.
- Changing notifications already sent, or a migration: the payload is JSON.
- Discord format output, the CSV export and the changelog, which stay English and are untouched.

## Impact

- `packages/api`: `schemas/notification.ts`, `lib/notification-group.ts` with its test, `services/trade/feed/query.ts` (`postsCteFor`, rendered `postsCte` unchanged), `services/notifications.ts`, `docs/notifications.md`, `docs/trade.md`.
- `apps/worker`: `lib/want-alert-match.ts` with its test, `job/want-alerts/record.ts`.
- `apps/web`: `features/notifications/notification-items.tsx`, a new `alert-link.ts` with its test.
- One extra statement per bell page that holds a post-backed alert, by primary key; a read-only plan on production comes before deploy. Worker and web ship from one commit, in either order.
- Builds on `alerts-when-a-deal-can-happen` and `off-trade-posts-stay-silent`, which ship first.
