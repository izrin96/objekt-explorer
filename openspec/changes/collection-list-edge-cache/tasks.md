# Tasks

Every task ends with `bun run check` (lint, typecheck, test) passing at the root. Nothing here writes to production. The root `.env` is production, so local runs use `.env.local`. Production is read only through public `GET` requests and a read-only pass over the proxy log. No `git stash`; use a WIP commit. The CDN steps are the owner's, by hand.

## 1. Headers at the origin

- [x] 1.1 Add `COLLECTION_LIST_CACHE_CONTROL = "public, max-age=0, must-revalidate"` beside `ifModifiedSinceMs` in `packages/api/src/lib/not-modified.ts`. Add `"cache-control": z.string()` to the 304 headers in `collectionListOutput` (`routers/collections.ts:36-39`), so the document shows it. Set `cache-control` to the constant on the 200 (`:98`) and the 304 (`:91`). Verify: `bun run check` passes, and `/api/v1/spec.json` from a local run lists `cache-control` on both responses of `GET /collections`.

- [x] 1.2 In `apps/web/src/lib/server/collection-list-cache-rules.ts`, add two pure functions with tests in `collection-list-cache-rules.test.ts`:
  - `listCacheControl(status)`: the constant for 200 and 304, `no-store` for anything else. Test 200, 304, 400, 404, 500 and 503.
  - `withoutCookieVary(vary)`: drops `Cookie` in any letter case from a `Vary` value, keeps the other fields in order, and returns `null` when none is left. Test `Cookie`, `Cookie, Accept-Encoding`, `accept-encoding, cookie`, `Accept-Encoding` and `null`.

  `bun run check` passes.

- [x] 1.3 Wire the rules:
  - `apps/web/src/server.ts`, after `paraglideMiddleware`: for the list path, set `Cache-Control` from `listCacheControl` and `Vary` from `listVary` (see "As built"). The route and `collection-list-cache.ts` set neither.

  Verify on a local run with `.env.local`, using curl against the dev server:
  - the unfiltered 200, a one-artist 200 and an `at=` 200 each carry `cache-control: public, max-age=0, must-revalidate` and `vary: Accept-Encoding`;
  - a conditional request gets a 304 with the same two headers;
  - `?originals=maybe` gets a 400 with `cache-control: no-store` and no `Cookie` in `Vary`;
  - `/api/v1/collections/rarity` still carries `Vary: Cookie`;
  - no response sets a cookie.

  `bun run check` passes.

- [x] 1.4 Review pass (verified by `bun run check`, `openspec validate --strict` and curl on `vite dev` at `localhost:3917` with a local database and Redis):
  - `ifModifiedSinceMs(header, nowMs)` counts a date more than 60 s after now as no header (full 200); `nowMs` is threaded through the router, `isNotModified` and `chooseAnswer`; tests cover future, now, one second ago and the margin edge (design Decision 8).
  - `isCollectionListPath` in the rules module matches the path with one optional trailing slash and nothing else, and `src/server.ts` uses it; tested. On `vite dev` the slash form reaches `routes/api/v1.collections.ts` and `cachedCollectionList`, and its headers equal the plain path's.
  - `bun-server/vary.ts` `varyNamesAcceptEncoding` matches the field exactly (comma split, trim, any case, `*`); `compress.ts` uses it; tested.
  - Both plain 500s in `apps/web/server.ts` carry `Cache-Control: no-store`.
  - Simplify: `respond()` and `notModified()` in `collection-list-cache.ts` are back to their original headers. `src/server.ts` is the one place that sets `Cache-Control` and `Vary` on the path, and `listVary` keeps `Accept-Encoding` single however many times a layer appended it.
  - Spec and docs: the first requirement no longer claims headers depend only on the address and `If-Modified-Since`; a future-date scenario, a not-stored scenario for other methods, the 404, 400, 500 rows, the trailing-slash and future-date decisions, and two new verification steps are written.

  As built: `apps/web/src/lib/server/collection-list-cache-rules.ts` also holds `listVary(status, vary)` (no `Cookie`, and `Accept-Encoding` once on 200 and 304) and `isCollectionListPath`. `apps/web/src/server.ts` sets `Cache-Control` from `listCacheControl` and `Vary` from `listVary` on the final response for the list path (with or without one trailing slash), instead of the route doing the first: that covers a thrown 500 and the 404 of other methods too. `apps/web/bun-server/compress.ts` no longer appends `Accept-Encoding` when `Vary` already names it. Checked with curl on `vite dev` and on a local production build (`server.ts`) for `br`, `gzip` and no encoding.

## 2. Deploy and check, before the CDN rule

- [x] 2.1 The owner deploys. Then run design Verification checks 0, 2, 4 and 5 against production. Check 0 (bare against Cookie, Origin and Accept-Language) must show identical headers and no `access-control-*`. Pass: the headers match design Decision 6, and `cf-cache-status` is still `DYNAMIC` on every request, since no rule exists yet. Record the output in design.md under "As built". `bun run check` passes on the branch.

## 3. The CDN rule (owner's step)

- [x] 3.1 The owner follows design Decision 7, steps 1 to 10, and notes the time T and which plan the zone is on. `bun run check` passes on the branch.

  As built: the rule went on at about 09:48 UTC on 2026-12-17. The zone's plan is not recorded yet.

## 4. Production verification

- [x] 4.1 Right after T, run design Verification steps 1 to 6, step 1 (a future `If-Modified-Since` on a fresh `probe` URL, then a plain GET that must be 200 with a full body; if not, disable the rule) first, and check 0 again. Pass: `MISS` then `REVALIDATED` or `HIT`. The browser-facing `cache-control` is exactly the origin's. The cookie request's body hash matches. The 400 is never served from a stored copy. `/holders` is `DYNAMIC`. Record each response's status line, `cf-cache-status`, `cache-control`, `vary` and `last-modified` in design.md under "As built". `bun run check` passes on the branch.

- [ ] 4.2 After the next real change to the list (a new collection, or the owner's Refresh collection list), run Verification step 7. Pass: the first request after it shows the new `Last-Modified`. Record it. `bun run check` passes on the branch.

- [ ] 4.3 24 hours after T, run Verification step 8 on the host (read-only, the counting query in design Context) and compare with the same hours before T. Pass: 200s on the path fall by at least 80%, and their bytes with them. Record both tables and the site's total proxy bytes before and after, and name what limits the change if it falls short. `bun run check` passes on the branch.

## 5. Rollback rehearsal

- [ ] 5.1 With the owner, during a quiet hour: disable the rule, then time how long it takes until `curl` on the unfiltered list shows `DYNAMIC`. Re-enable it, and time how long until `MISS` then `REVALIDATED` returns. Record both times in design.md under "Rollback", replacing "rule propagation time unverified". `bun run check` passes on the branch.
