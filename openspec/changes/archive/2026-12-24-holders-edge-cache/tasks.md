# Tasks

## 1. Caching headers

- [x] 1.1 Add `apps/web/src/lib/server/holders-cache-rules.ts`: the collection a path names (exact path only, or null), the seconds until its next refresh time (design Decision 2), and `Cache-Control` and `Vary` from status, cookie and time (Decision 3). Verify with `holders-cache-rules.test.ts`:
  - two pages of one collection, 40 minutes apart and with no refresh time between them, end at the same moment;
  - the result is always between 1 and 5,400, also at the refresh time itself;
  - the 192 slugs of a made-up set end in at least 60 different minutes;
  - a cookie gives `private, no-store` whatever the status, and 400, 404 and 500 without one give `no-store`;
  - a trailing slash, `/api/v1/collections`, `/api/v1/collections/a/b/holders`, `/rpc/collections/holders` and a language prefix name no collection.

  Lint, typecheck and build pass for `apps/web`.

  Done 2026-12-23, 8 tests. The headers and the cookie rule are one function, `holdersCacheHeaders`.
- [x] 1.2 Set the headers in `apps/web/src/server.ts`, beside the list's (Decision 4). Verify with `curl` on the dev server, with a local database: without a cookie, 200 has the public header and `Vary: Accept-Encoding`; with any cookie, `private, no-store`; `limit=500` gives 400 and `no-store`; `/api/v1/collections` answers with the same headers as before. The Holders tab loads over `/rpc` with unchanged headers. Lint, typecheck and build pass for `apps/web`.
  - Done 2026-12-23, on the built server (`server.ts`) instead of the dev server, so compression is covered too, with local databases and a made-up ranking in Redis. Both pages of a collection got the same end, another collection a different one. Any cookie gave `private, no-store`, also with `limit=500`. A `POST` and `limit=500` without a cookie gave `no-store`. A trailing slash and `/rpc` got no caching header, as before. No account was signed in: that a session's own rows are marked is unchanged code and was not tried.
- [x] 1.3 Describe the age in the API reference (Decision 6). Verify: `/api/v1/spec.json` on the dev server holds the text. Lint, typecheck and build pass for `packages/api` and `apps/web`.
  - Done 2026-12-23.
- [x] 1.4 Add one line to `packages/api/AGENTS.md`: a signed-out holders answer is kept by the CDN for up to 90 minutes, so nothing in it may depend on the caller except through a cookie. State here that no other `AGENTS.md` changes. Verify: `bun run check` and `openspec validate holders-edge-cache` pass.
  - Done 2026-12-23. No other `AGENTS.md` changes. The line first went into `apps/web/AGENTS.md`; the code review moved it to the package where such data would be added.
- [x] 1.5 Fix what the code review of 2026-12-23 found: the time is read before the request runs, the API reference says that pages expire together (not that they refresh together), and one name and one type are shared. Verify: `bun run check` and the web build pass, and `curl` on the built server gives the same headers as in 1.2.
  - Done 2026-12-23, with the comment pass after it. An escaped letter in the slug stays as it is (design, Risks). No test covers that the time is read first; the name `requestedAtMs` says so.

## 2. Before it goes live

- [x] 2.1 Count, read-only in the proxy's log, the holders requests of one full hour before the rule. Verify: the number is recorded here, next to the 41,163 an hour of 2026-12-23.
  - Done 2026-12-23: 41,751 from 04:00 to 05:00 UTC and 41,745 from 05:00 to 06:00 UTC, all clients together.

## 3. On production

- [x] 3.1 The owner deploys the web. Verify with public `GET` requests: the headers match Decision 3, and `cf-cache-status` is still `DYNAMIC`.
  - 2026-12-23 09:24 UTC, `a212c426` (the running image's digest is the one CI built): two pages of one collection had the same `s-maxage` (841 s, as worked out from the slug), another collection had 753 s; a cookie gave `private, no-store`; `limit=500` gave 400 with `no-store`; all were `DYNAMIC`.
- [x] 3.2 The owner adds the rule (Decision 5) and names the zone's plan, recorded here with the time. Verify, from two places:
  - the second request for a page is a `HIT`, and one with a cookie is not;
  - `limit=500` is never a `HIT`;
  - for a collection within 5 minutes of its refresh time, a request after that time gets a new answer;
  - no copy is older than 90 minutes, worked out from its `s-maxage`.

  If the third or fourth fails, disable the rule and ask the owner.
  - 2026-12-23, rule on before 09:27 UTC, zone on the Free plan. Checked 09:27 to 09:28 UTC from Singapore (SIN) and from the server (ICN):
    - the second request was a `HIT`, also with the parameters in another order; a cookie was `DYNAMIC` both times; `limit=500` was `BYPASS` both times;
    - four collections asked for 46 to 48 s before their refresh time were `HIT` until then, and all had a new answer 12 s after it, from both places. The Free plan's 2-hour minimum does not apply to an `s-maxage` from the site;
    - the server's location got the copy made for Singapore, so one copy serves both, and it did not start the time again: it expired at the refresh time too;
    - the copies kept after the refresh time had `s-maxage=5388`, so none outlives 90 minutes.
- [ ] 3.3 Two hours after the rule, count again as in 2.1. Verify: no more than 4,500 holders requests an hour reach the host at the same demand (2,336 expected). A missed target is reported to the owner, with the share of `HIT` by location if tiered caching looks at fault.
  - Skipped: the owner decided on 2026-12-23 that the count is not needed. So the 4,500 an hour was never checked. That the CDN answers repeats, and lets go of them at the refresh time, was checked in 3.2.

## Workflow follow-up

- `design/backlog.md`, "Rate limit and cache the public API": the cache part is done with this change, and its note that there is no cache is out of date. The file has uncommitted edits by the owner, so ask before changing it.
- Archive after 3.3, and after `collection-list-edge-cache` if that is ready first; both add to `api-openapi` under different names.
