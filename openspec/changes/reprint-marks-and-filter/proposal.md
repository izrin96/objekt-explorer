# Proposal

## Why

The RS mark is live, but a few places still name one copy and don't say it is a reprint: a trade notification, a row in My trades and a collapsed offer in chat. And an owner with originals and reprints of the same collections can't see one version at a time, so pricing all their reprints means ticking them one by one.

## What Changes

- **Notifications.** A trade notification that names a serial says when that copy is a reprint: a wrong copy sent, declined, due or accepted automatically, and an objekt that left the wallet. Notifications already stored stay as they are.
- **My trades.** The one-line summary of a row says it too.
- **Collapsed offers in chat.** Both the summary line and the small thumbnails say it.
- **A Version filter** with All, Original and RS, on a profile's collection page and on lists bound to a profile. It is in the URL like the other filters, and works with hidden serials, Combine, Compare and a checkpoint. A copy with no mark counts as Original. A row that is no copy, such as a missing collection, matches neither.
- **Set price on one version.** An owner chooses RS, then Select all, then Set price. Set price itself does not change.
- **Add to list** takes only the copies the Version filter shows, also while a large collection is still loading.

Routes: `/@$nickname`, `/@$nickname/list/$slug`, `/list/$slug`, `/trade/mine`, `/messages/$id`, and the bell on every page.

## Non-goals

- The filter on want lists and on lists not bound to a profile. Their entries name a collection, so none of them could match. `original-and-reprint-price` gives an unbound sale list its versions.
- The filter on Progress, Statistics, Trade history, `/activity`, Market, Trade, the home page, or the pickers in chat, the composer and the offer builder.
- The Holders tab and the CSV export.
- The 15 to 20 minutes in which a new reprint has no mark yet. It counts as Original until then.
- Marking old notifications, or correcting one whose copy was marked later.
- A price for each version in one dialog. On a bound list each copy keeps its own price.
- A changelog entry, until the owner announces RS.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-reprints`: the mark in one-line summaries, in trade notifications and on a collapsed offer; the Version filter, and what Select all and Add to list take while it is on.

## Impact

- `packages/lib/src/reprint.ts`: the two version words, for this filter and the two changes after it.
- `packages/api`: the copy in a trade notification's payload gains an optional `reprint` (`schemas/offer.ts`, `services/offer/verify.ts`), and `docs/notifications.md` says so.
- `apps/worker`: a type name in four files. The trade verifier writes the new field through the shared code.
- `apps/web`: `features/filters/`, `features/objekt/reprint.ts`, `features/profile/collection-view.tsx`, `features/list/list-view.tsx`, `features/offers/format.ts` and `offer-card.tsx`, and two new strings in en, ko and ja.
- No migration and no new read. The web and the worker deploy in either order.
