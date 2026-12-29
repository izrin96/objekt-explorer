# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches.

## 1. Collect

- [x] 1.1 Add the `objekt_variant` table (hand-written SQL in `packages/db/indexer-migrations/`, mirrored in `src/indexer/schema.ts`) and `cosmo_objekt.variant` with `cosmo_session.variant_consented` (one migration in `packages/db/migrations/`), as design.md, Decisions 1 and 5 say. Verify: both apply twice to a local database without an error. The owner runs them on production.
- [x] 1.2 Read `variant` in `summaryObjektSchema` and record it in `observationsOf` and `upsertObjekts`. Verify: tests cover `REPRINT`, null, a missing field, an unknown word and a malformed one; a refreshed record gains its variant; the number of requests to Cosmo is unchanged.
- [x] 1.3 Name the variant in the consent text in en, ko and ja, show the reconnect line to accounts connected before, set `variant_consented` at sign-in (`packages/api/src/services/cosmo-session/qr.ts`), and record a variant only when it is set. Verify: tests cover a session with and without it; the section matches `specs/web-cosmo-session/spec.md` with no account, an old one and a new one. The owner approves the text in all three languages before it is released.

## 2. Decide

- [x] 2.1 Write `apps/worker/src/lib/reprint-rule.ts` with tests. Verify: a test for every scenario in `specs/worker-reprints/spec.md`, plus a chain (bought, gridded, spun, spun again), a batch within 10 minutes of a spin, and the same input run twice.
- [x] 2.2 Write `job/reprints.ts` and register it in `src/index.ts`, with the cursor, the final-height stop and one log line per run that changed something. Verify: against a local copy it catches up from the opening, a second run writes nothing, and removing the cursor changes no row. `EXPLAIN` on production, read-only, shows an index for every read, and one batch takes under 5 seconds.
- [x] 2.3 Write `script/reprint-report.ts`, which refuses a connection that can write. Verify: it prints agreements and disagreements by source, the undecided Specials, and online season 01 First and Double minted outside their sale with no spin before them.

## 3. Compare

- [x] 3.1 After the owner has run the migrations and deployed the worker, run the report on production, read-only, and record its counts here. Verify: the owner accepts the result (design.md, Decision 8) before group 4 is released.
  - 2026-12-28 15:41 UTC, `izrin96` synced (184 objekts, 1 of them a reprint), mints from the opening on: sale 39,279 reprints; grid 949 reprints, 23 originals; spin 1,972 reprints, 422 originals. Compared with Cosmo: 1 bought objekt, agrees. No spun or gridded one to compare. 0 disagreements, 0 reprints the rule does not cover, 0 Specials with no grid, 0 First or Double unexplained.
  - The target of 30 (5 spun, 5 gridded) is out of reach by waiting: the 9 other live accounts hold 1 reprint between them, a bought one.
  - Accepted by the owner on 2026-12-29.
  - 2026-12-29 01:00 UTC, ARTMS added after the release (design.md, Context), dry run of the rule on production: 3,098 ARTMS reprints, 0 undecided Specials. Cosmo has no answer to compare: the connected accounts hold no ARTMS objekt from the sale. Deploying the worker shows these marks at once, so the owner's word to deploy is the acceptance.

## 4. Show

- [x] 4.1 Add `reprint?: true` to `OwnedObjekt` and its output schemas, `reprintsAmong`, and the lookup in the owned read; pass it through `mapOwnedObjekt`'s callers, hidden-serial lists included. Verify: tests for the mapping; `/api/v1` omits the field for an original; the owned read is timed before and after on production, read-only, with a heavy account.
- [x] 4.2 Pass it through the other reads that name a copy: Market listings, the drawer's Serials and Owned, the offer picker, offers, trades, chat cards, the add pickers and the staff trade view. Verify: list each reader found by searching the services for `serial` and say what it does now.
- [x] 4.3 Add `ReprintChip`, its strings, and its place in `ObjektCard` and in the rows that print a serial. Verify at 1440 px and 390 px, light and dark, in en, ko and ja: with a pin, a lock, a ratio, a count, a tick and Not transferable, nothing covers anything; a mixed stack shows no chip; home, want and unbound lists show none; a screen reader reads "Reprint" once.
- [x] 4.4 Add the rim and the sparkles to the drawer's card, and the exception to `apps/web/DESIGN.md`, for RS cards only. Verify: it shows for a reprint opened from a profile, a list and an offer, not for an original or a collection; it is not cut off on a phone; it stays while the card is flipped or plays motion; the rim's colours and the stars stay still with reduced motion, the stars let every click through and cover neither the serial nor the chip, on a light and a dark photo. Show the owner a screenshot or a recording before release.

## 5. Check

- [x] 5.1 Walk the surfaces in proposal.md on a local copy with a reprint and an original of one collection, signed in and signed out. Verify: the marks match the specs, and an objekt with no row looks as it does today.
- [x] 5.2 Document the rule in `apps/worker/AGENTS.md` and the table's owner in `apps/indexer/AGENTS.md`, add a changelog entry in English, and say which `AGENTS.md` files changed. Verify: `bun run check` passes. The changelog entry was written, then taken out on 2026-12-29: the owner is not ready to announce it.

## Workflow follow-up

- A native reader checks the new ko and ja strings.
- After 2027-01-01 15:00 UTC, run the report again for late deliveries.
- Take the RS mark and the look out of `design/backlog.md` once this is live, and tell Neaylis.
