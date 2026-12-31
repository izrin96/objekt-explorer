# Design

## Context

`pairSpins` in `@repo/lib/spin-pairing` is the one place that pairs a spin with its reward. Two callers feed it: `withSpinRewards` on the server, from the indexer's `transfer` rows, and `pairLiveRewards` in the browser, from socket messages. An event today carries an id, an address, a time and an artist. Nothing is stored, so a changed rule applies to every spin the next time it is read.

## Goals / Non-Goals

**Goals:**

- One rule for the server and the live feed, so a row doesn't change its reward on refresh.
- No extra round trip to the indexer.

**Non-Goals:**

- Telling a single same-season purchase from a reward.

## Decisions

### 1. Season is matched exactly, beside the artist

`SpinEvent` gains `season`. Both sides read it from the collection row, so the value is spelled the same and needs no case folding, unlike the artist.

Alternative: match the season only for tripleS. Rejected: ARTMS and idntt showed the same pattern with no exception.

### 2. A transaction is taken whole or not at all

Mints gain `tx`, the transaction hash. `pairSpins` takes mints in time order, grouped by `tx` within one address. It pairs each mint of the group with an open spin as today, and keeps those pairs only if every mint of the group got one; otherwise the spins stay open for later mints. A single mint is a group of one, so there is no second code path.

Alternative: drop every group of two or more, as `reprint-mark` plans. Rejected on what production shows. Cosmo sometimes mints many people's rewards in one transaction, and someone who spins twice quickly can get both in it. In eight days (2026-12-19 to 26) this happened twice:

| Spins before it | Received together | People in the transaction |
| --- | --- | --- |
| Two Divine02 First, 35 and 13 seconds before | Two Divine02 First | 22 |
| Two Atom02 First, 59 and 27 seconds before | Two Atom02 First | 16 |

In the other four groups of two or three that had a matching spin within 10 minutes, fewer spins were still without a reward than objekts arrived, so this rule reads them as bought.

The number of people in the transaction can't decide it: bought bundles also share transactions with other people.

### 3. The server reads both columns in the statement it already runs

The mint and spin reads in `withSpinRewards` already fetch the `transfer` row, and look up the artist by `collection_id`. The hash comes from that row, and the season from the same collection row as the artist, in one lookup per row. A plain join was tried and dropped: the planner hashed the whole `collection` table, and the read went from 11 to 75 ms on production. Two lookups, one per column, read 60% more pages. A lateral subquery with `LIMIT 1` reads both columns once and keeps the old plan. All mints of a transaction have the same timestamp, so a read window never holds half a group.

### 4. The live feed counts the mints it already holds

`ActivityItem` already carries `transfer.hash` and `objekt.season`. A transaction does not always arrive in one piece: the worker publishes each transfer on its own, the browser gathers them for 100 ms, and a page that opens replays only the last 50. So `pairLiveRewards` adds to the new mints the ones of the same transaction it already holds, from the loaded pages and the live rows, before it pairs.

Alternative: have the worker send how many mints came together. It would close the gaps listed under Risks, for a worker deploy and a field in the socket message. Rejected for now: the gaps are rare and a refresh corrects them.

### 5. `reprint-mark` uses this rule as it is

Its plan drops every group before pairing, and says any season counts for a spin's result. Both go: the worker calls the same function, and its spec points to `web-spin-results` with no exception of its own.

## Risks / Trade-offs

- [Two spins break and the owner then buys exactly two objekts of that season within 10 minutes] → both are shown as rewards, as today. None was seen in eight days.
- [A reward and a bought bundle land in one transaction] → the spin shows Broke. None was seen; the opposite mistake, a bundle taken for a reward, is the common one.
- [Cosmo starts to give rewards from another season, for example during an event] → those spins show Broke. Count spins that broke with a single mint of another season within 30 seconds; today there are none.
- [The live feed misses part of a bundle: the first piece of a split one is a single mint, or the page's filters keep the rest out] → the spin shows a wrong reward until the page is refreshed. About three bundles a day follow an open spin, over the whole site.
- [A filter hides one of the two spins behind a double reward] → the other shows Pending, then Broke, until the page is refreshed. Two double rewards were seen in eight days.
- [A chain of spins and double rewards runs past the edge of the 30-minute read window] → a spin can lose its reward on that page. Only a made-up case shows it.
- [The read gets slower] → time it on production, read-only, before the deploy.

## Migration Plan

A web deploy. No migration and nothing to backfill. Rolling back the web restores the old pairs.
