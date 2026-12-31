# @repo/api

The worker imports some `services/` modules and cannot load `env.ts` or `services/redis`; `apps/worker/src/import-boundary.test.ts` fails when a module's import chain reaches either.

A set of ids is one statement (`inArray`, or `= ANY($1)` with one array parameter for a large set); a batch write is one `UPDATE … FROM unnest(…)`.

A Market read of every listing asks for versions and slugs with a join or in `lib/listing-versions.ts`, never with `= ANY`: in the summary that was four times slower.

An answer of `GET /api/v1/collections/{slug}/holders` to a request without a cookie is marked for a shared cache (`apps/web/src/lib/server/holders-cache-rules.ts`), and once the CDN's rule is on, everyone gets the same copy for up to 90 minutes. Nothing in it may depend on the caller except through a cookie.

The context's `surface` decides which reads are limited (`lib/read-budget.ts`): a handler that serves the router and does not set it has no read limits. A budget reads `context.headers`, never a batch item's own headers, which a script writes itself.

A want can ask for one version (Original or RS), so code that asks whether a want fits an entry compares match keys, never `collection_slug` alone (`docs/lists.md`, Wants of one version).

## Domain docs

Read the doc before changing code in its row:

| Changing                                                                                                                                                                                        | Read first              | Sections                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `services/trade/`, `routers/trade.ts`, `lib/trade-{feed,posts,post-rows,post-save,post-state,drafts,viewer,people-order,rank,reprint,person,sql}.ts`, `schemas/trade*.ts`, `schemas/open-to.ts` | `docs/trade.md`         | Trade matching, Trade posts                                                                                                                                                                                                                                                                        |
| `services/offer/`, `services/trade-fault.ts`, `routers/offer.ts`, `lib/offer-*.ts`, `lib/trade-{match,notes,settle}.ts`, `schemas/offer.ts`, `schemas/offer-ask.ts`, `schemas/asking-total.ts`  | `docs/offers.md`        | Offer get sources, Offer give picker, Estimated serials, Objekts sent before Accept, What ended a cancelled offer, Fixing a cancelled offer, Wrong copies, Legs marked as received, Money trades that end badly, Received objekts, Receiving profile, Cancel by agreement, A party who can't trade |
| `services/chat/`, `routers/chat.ts`, `lib/chat-rules.ts`, `lib/needs-you-sql.ts`, `schemas/chat*.ts`, `schemas/trade-step.ts`                                                                   | `docs/chat.md`          | Chat: the first message is the start, Chat: requests and the icon's dot, Chat: deals, Chat: replies, Chat cards                                                                                                                                                                                    |
| `services/list/`, `routers/list*.ts`, `lib/list-*.ts`, `lib/rule-*.ts`, `lib/{want-count,exact-wants,compare-version}.ts`, `services/compare.ts`, `schemas/list*.ts`, `schemas/trade-ratio.ts`  | `docs/lists.md`         | Lists, Sets, Versions, Want count, Want-list rules                                                                                                                                                                                                                                                 |
| `services/notifications.ts`, `services/offer/notes.ts`, `lib/trade-settle.ts`, `routers/notifications.ts`, `lib/notification-*.ts`, `schemas/notification.ts`                                   | `docs/notifications.md` | Notification groups, List alerts, Offer notes, Trade notes, Cosmo session expiry                                                                                                                                                                                                                   |
