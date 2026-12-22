# Proposal

## Why

The alert job tests every waiting match again on every run, whether or not anything changed. In the hour measured on production on 2026-12-22 it ran 8,628 Can swap tests, 69% of the time of the Trade statements read, and load rose at every run. It also breaks its own promise of 24 hours: some entries are dropped after about 17 minutes because the waiting list is full, and others never expire.

## What Changes

- A waiting match is tested again only after a change to either person that can let it pass, still within 10 minutes of that change. Matches waiting on ownership follow the same rule.
- Every waiting match is also tested once every 6 hours, in case a change was missed.
- Every left-out match waits exactly 24 hours, counted once. The limits of 20,000 and 5,000 waiting entries go.
- Only a match that was already waiting can alert later. Adding a want, turning alerts on, putting a list on Trade or unblocking someone no longer alerts for a listing that was there before.
- A run makes at most 1,000 Can swap tests. The rest go first in the next run, so an alert can take longer than 10 minutes on a very busy run, and none is dropped.
- The read of new entries stops scanning all new entries once per list side (24.8 s on average in that hour).

More matches alert than today, grouped as `quieter-list-alerts` says. That change ships and is archived first, and this change's Want-list alerts text is written on top of it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-notifications`: Want-list alerts and A post's lists back on Trade change. Five requirements are added: how long a left-out match waits, what tests it again, the six-hour test, what cannot alert later, and what a busy run carries over. Reverse-direction alerts follows them through its existing reference to the recheck rules.

## Routes

The worker job `want-alerts`. No page changes, no `/rpc` or `/api/v1` route changes its input or output, and alert links stay as they are. `trade.bump` now also marks the person as changed.

## Non-goals

- The Can swap test itself, which stays the one For you applies.
- What a single Can swap test costs. This change makes fewer of them.
- Grouping, labels, settings and the once-only rule.
- The second load rise at about :13 to :17 past the hour, whose cause is not known.
- Alerts already sent.

## Impact

- `packages/db`: a new table `want_alert_waiting`, with a migration that runs before the worker deploy. No existing table changes.
- `apps/worker`: `job/want-alerts/`, `lib/want-alert-state.ts`, `lib/want-alert-match.ts`, a new pure module for changes, their tests, and `AGENTS.md`.
- `packages/api`: `bumpPerson` bumps the person's Trade version, so the web needs a deploy too. `services/moderation/safety.ts` exports when a trade block or ban ended.
- Reads two more indexer tables, `transfer` and `transferability_update`. It writes nothing there.
- Shares no files with `want-count`, so either can ship first.
