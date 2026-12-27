# Design

## Context

- `confirmLeg` (`services/offer/confirm.ts`) locks the trade row, checks that the leg is open and that no wrong copy on it is pending, and closes it with `confirmed_at` and no transfer. It never reads the chain.
- The verifier runs every 2 minutes. It matches all open legs in one pass (`loadOpenLegs`, `matchOpenLegs`), and a transfer is spent on one leg only through the leg that recorded it. A leg closed by hand records none.
- `cancelTrade` (`services/offer/trades.ts`) already does the look this change needs: match, then `isBehind` and `indexerCaughtUp`, then match again. `indexerCaughtUp` waits up to 20 seconds until the indexer has written every block mined before the call, and says no when it can't tell or when a transfer between the two is held for its metadata.
- `nearMisses` lists wrong copies, including ones the trade already recorded.

## Goals / Non-Goals

**Goals:** a delivery that was mined before the press is never closed over by hand, and never counted for a second leg.

**Non-Goals:** any change to the verifier, to what a confirmed leg counts as, or to legs already confirmed.

## Decisions

### 1. Refuse, don't verify the leg on the spot

When the look finds the delivery, the press is refused and the next verifier run records it, at most a few minutes later. Verifying inside the request would write the leg, its notes, the received objekts and the end of the trade from a second place, for a gain of two minutes.

*Alternative:* close the leg by hand and attach the transfer to it. That needs the same writes, and still has to decide which leg the transfer belongs to.

### 2. The whole collection between the two people, not only the pressed leg

Two any-copy legs of one collection look the same to the receiver, but the matcher gives the transfer to the older one. A look at the pressed leg alone would let a press on the other through, and one delivery would close both. Two trades between the same people are no different: the older trade takes the transfer. So the press is refused when any open leg with the same giver, receiver and collection, in any trade, has a transfer that isn't shown yet. The wait is short: once the verifier records it, a press on the leg still waiting goes through. With two trades the refusal's "This trade shows it" can be about the other one; that is rare enough to keep one line.

### 3. A different copy counts as a delivery

A wrong copy not yet recorded refuses the press too, since the receiver is about to be asked to accept or decline it. One already recorded on that leg doesn't: a pending one refuses with `copy_pending` as today, and after a decline the receiver may have got the right copy another way.

### 4. One look, shared with Cancel

The "behind or not caught up" part of `cancelTrade` moves to one function in `services/offer/trades.ts`, called by both. It can't sit in `verify.ts`: the worker imports that file and can't load Redis or `env.ts`. The rule of decision 2 and 3 is a pure function in `lib/trade-match.ts`, over the legs, the match, the near misses and the recorded copies, so it is tested without a database. Which copies are already recorded is `recordedCopies` (`verify.ts`) and `unrecordedMisses`, moved there from the worker: if the two ever read it differently, a press could be refused for good. The worker behaves the same, so it needs no deploy.

`confirmLeg` loads only the legs this giver gives, which hold every leg that competes for their transfers. The look runs before the transaction, so no row lock is held for up to 20 seconds. A verifier run in between can close the pressed leg or record a copy on it, and the checks under the lock refuse as today. It can also give the delivery to another leg of decision 2, which the second look then no longer sees, so the lock also refuses when any leg of the first look has a `tx_hash` by then.

### 5. Refuse when the site can't tell

A press while the indexer is behind is when people are most likely to press too early. A trade doesn't expire while the indexer is behind, so waiting costs the receiver nothing. This also holds a genuine press back until the indexer has caught up, as Cancel does.

### 6. Words

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Dialog, first paragraph | Just sent to a profile you linked? Wait a few minutes: it shows as verified here by itself. | 연결한 프로필로 방금 보낸 오브젝트라면 몇 분만 기다려 주세요. 여기에 자동으로 확인됨으로 표시됩니다. | 連携済みのプロフィールに送られたばかりなら、数分お待ちください。ここで自動的に確認済みと表示されます。 |
| Refusal | It has arrived at your profile. This trade shows it in a few minutes. | 프로필에 도착했습니다. 몇 분 안에 이 거래에 표시됩니다. | プロフィールに届いています。数分以内にこの取引に表示されます。 |

The refusal says "shows", not "verified", since a different copy waits for an answer instead. The new code is `delivery_arrived`. While behind, `offer_refused_indexer_behind` is reused.

## Risks / Trade-offs

- **A press can take up to 20 seconds** when the indexer lags. The button shows it is loading, as Cancel does.
- **A transfer mined after the press** isn't seen. The receiver can't have it yet, so this is a press on an objekt they never got, which the dialog already warns against.
- **A tab open since before the deploy** doesn't know the new code and shows the general error text. The leg stays waiting, so nothing is lost.
- **A local dev server without an RPC endpoint** refuses every press as behind, as it does for Cancel.
- **ko and ja** are not checked by a native reader yet.
