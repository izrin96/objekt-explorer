# Design

## Context

`mergeAnchors` (`lib/cosmo-anchors.ts`) takes three paths today. In a batch with a manual anchor and no v1 serial, reads join when `fitTogether` passes for the whole batch. In a batch with a v1 serial, a read is only compared. In a batch with neither, reads must share one count, and each is then checked by `checkManualAnchor`. Every serial path takes its anchors from this one function through `withConfirmed`.

## Goals / Non-Goals

**Goals:**

- One path for every batch, replacing the three.
- The same anchors as today for every batch on production now.

**Non-Goals:**

- No stored state. Which anchors count is worked out on each run from the anchors and reads, so an excluded read or a removed anchor takes effect at the collection's next rewrite.

## Decisions

### One decision per batch

For each batch holding reads, with V its v1 serials, M its manual anchors and R its reads:

1. V + M + R fit: all of them anchor.
2. Otherwise, if M is not empty, R holds at least two reads, and V + R fit: V + R anchor. Then each manual anchor, newest first, joins if it fits with what has joined so far. The rest are set aside.
3. Otherwise: V + M anchor, and R is left out.

R includes a read on a manual anchor's own token. When the two agree, they are one anchor in the fit but the read still counts towards the two. When they disagree, two serials on one token never fit, so step 1 fails.

"Fit" is `fitTogether` plus the present check that no objekt loses its serial. That check compares with the numbering the batch has from V + M in step 1, and from V alone in step 2. A batch with no other anchor counts from 1 at its start, so there it means no objekt may fall below serial 1, which is what `checkManualAnchor` refuses today. Between two anchors that fit, the placement below never gives a serial under the lower anchor's, so the check only bites before a batch's first anchor.

### Two v1 serials are never tested against each other

`fitTogether` checks neighbours in token order and skips a pair when both are v1 serials. They are Cosmo's own numbers, so an odd pair among them says nothing about a read elsewhere in the batch. A v1 batch can hold thousands of them, so own tokens between neighbours are counted by binary search in one sorted list instead of a scan per pair.

### Two reads outvote a manual anchor, one does not

Both a read and a manual anchor claim to be Cosmo's number, but a manual anchor passes through a person, or is inferred. One read can still be wrong about the holder or the token, so it takes two on different tokens that fit together. The owner chose this on 2026-12-23. `29519351 = #38` on `cream02-hayeon-348a` fits with its batch's reads, so it is used at step 1 and never set aside.

### A drop falls on unminted tokens

`computeOfflineSerials` counts every objekt from its nearest anchor, so a drop of 6 always lands at the midpoint. If the tokens there are minted, serials that were right move and repeat. Each token that takes no serial is one the collection has not minted, so the drop is placed on those: as many as it needs, nearest the midpoint first. Serials then rise by at least one per minted token, so none repeats, and where only one place is possible it is found.

Measured on the A-drop export of 2026-12-23, over 5,455 anchored batches: 8 serials move in 4 collections (2 of them on `cream02-hayeon-348a`), and repeated serials go from 3 to 0. With 90% of the v1 serials hidden in the 92 batches that hold a drop, the two rules differ on 402 of 338,130 predictions; the new one is right on 194 of those and the old one on 174. So this ends repeats and finds a proven place, but between two far anchors it is still a guess.

The rule sits in `computeOfflineSerials`, so it covers every kind of anchor. Two neighbours that do not fit, which only v1 serials can be, keep the nearest-anchor rule. The chosen tokens are worked out once per pair of anchors, from the collection's minted tokens.

### The report

A read left out stays a **conflict**, and a read used at another count than the v1 serials and manual anchors alone give stays a **shift**. A manual anchor set aside is a new list, by token and stored serial, with the serial its token gets instead. It counts as needing the owner, so the line is a warning.

The tally is recorded before a run knows whether it will write, so a collection with an applied shift would log it on every run that checks it. The writers tell the tally which collections they wrote, and only those collections' shifts are listed at `info` and counted; the rest go to `debug`. Conflicts, refusals and set-aside anchors still show every time, since they wait for the owner.

### The API keeps its rule

`pinnedByConfirmed` (`packages/api/src/lib/confirmed-pins.ts`) calls a reads-only range exact when its reads share one count. Two reads "disagree" in that sense whether or not they fit together, so `web-trade-offers` ("Estimated serials are marked") stays true as written: a range with two counts keeps "~". Between two counts the switch falls halfway by guess, so "~" is honest there. Matching the worker would need the collection's minted tokens in a hot read, for a case that does not exist yet.

## Risks / Trade-offs

- [Two right values more than 15 apart, with a whole block of another collection between them, would look like a misfit, and a right manual anchor would be set aside] → Never seen: the largest single drop in 5,102 A-drop blocks is 9. The warning names the anchor, and nothing is deleted.
- [Two wrong reads outvote a right anchor] → Reads count only when the chain confirmed the holder. The operator can exclude one (`serial_eligible = false`).
- [A read in a v1 batch moves its neighbours that minted after the cutoff] → Only when it fits, and the measured effect today is 0.
- [When one of the chosen tokens mints, the next one takes its place, and the serials between the two move by 1] → Only near the midpoint, where they were a guess. A read there settles it.
- [A set-aside anchor still marks its range exact in `anchoredSerialIds`, so a range numbered by reads at two counts shows no "~"] → Accepted: it needs a set-aside anchor and a drop between the reads in one range, and the warning asks the owner to clear the anchor.
- [A set-aside anchor still shields its batch from drift probes] → Accepted: the reads anchor that batch.

## Migration Plan

1. Archive `cosmo-reads-beside-manual-anchor`.
2. Compare the old and new code on one read-only production snapshot, for every offline collection with ranges. Expect only the 8 serials above, or their count on the day.
3. The owner deploys the worker.

Rollback: revert the worker. Any collection the rule moved returns at its next rewrite, or at once with `script/renumber-serials.ts`.
