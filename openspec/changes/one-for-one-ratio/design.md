# Design

`api/` is `packages/api/src/`, `composer/` is `apps/web/src/features/trade/composer/`. Names are as of `64be14793`. For why the columns are as they are, see `archive/2026-12-31-one-ratio-per-post/design.md`, Decisions 1 to 3; for the block itself, `archive/2026-12-31-enforce-post-ratio/design.md`.

## Context

- `trade_post.ratio_give` and `ratio_get` hold null, null (never said: the lists' ratios are read), 1, 1 (said none: they are not) or a pair. Checks: both or neither, and each 1 to 99.
- Every save of a Swap post with no ratio sends and stores 1, 1. So the 229 rows that hold it don't tell who typed it.
- **Every reader goes through `postRatioOf`** (`api/schemas/trade-ratio.ts`): the feed, the full side list, the list pages, the offer picker, the offer rules. After it a ratio is only a pair, and no code but `isNoRatio` treats 1 and 1 apart. Checked one by one:

| Reader | What it does with the columns |
| --- | --- |
| SQL of the feed, picker and offer services | Selects them for `postRatioOf`; none filters or sorts by them |
| Public API, Trade feed and `GET /lists/{slug}` | `ratio` and `postRatio`, after `postRatioOf` |
| Worker jobs, alerts, matching, `trade-post-drift.ts` | Never read them |
| `fill-post-ratios.ts` | Reads and writes them itself: only rows whose `ratio_give` is null (Decision 1) |
| Discord format, CSV, copies | Never carry a post's ratio |
| `offer.ask_ratio_give`, `ask_ratio_get` | Another table: 1 and 1 already fits its checks, and `askView` returns it as a pair |

- **In the web, `isNoRatio` is asked in three places:** `offersMeet`, `sideFollows` (both `composer/ratio-line.ts`) and the badge in `composer/ratio-line-item.tsx`.

## Goals / Non-Goals

**Goals:** an old row, an old tab and an old server can only ever mean "no ratio" by 1, 1; a rollback needs the old web image alone; the sum, the refusal and every message stay as they are.

**Non-Goals:** see the proposal.

## Decisions

### 1. A typed 1 for 1 is stored as 1, null

| Stored | Means | A build from before reads |
| --- | --- | --- |
| null, null | Never said | The same |
| 1, 1 | Said: no ratio | The same |
| **1, null** | **1 for 1** | Never said |
| any other pair | That pair | The same |

One check on `trade_post` is widened to let that one new value in:

```sql
(ratio_give IS NULL) = (ratio_get IS NULL) OR (ratio_give = 1 AND ratio_get IS NULL)
```

The range check passes it as it is. `postRatioOf` turns it into `{ give: 1, get: 1 }`, and nothing after it knows how it was stored. `savedRatio` (`api/lib/trade-post-save.ts`) is the only writer.

It looks odd in the table, and it is chosen for what it does with a build that doesn't know it:

- **No row is rewritten,** so the 229 keep their meaning, and no old row can be misread: no old row holds 1, null, since the check refused it.
- **Every save of an old build replaces both columns,** so nothing of the typed 1 for 1 is left to come back later. This is what the other ways lack.
- **An old build reads no ratio into it.** `postRatioOf` there answers null as soon as one of the two is null: no badge, no block.
- **The new build runs before the migration too,** apart from saving a 1 for 1, since it names no new column. That matters because a restarted web container can start the new build before the migration ran.
- **`fill-post-ratios.ts` leaves such a post alone,** since `ratio_give` is not null. The other way round, null, 1, would be filled over.

The checks were tried on a temporary table in the local database: 1, null goes in, and 3, null, null, 1 and 0, null are refused.

*Instead:*

| Option | Why not |
| --- | --- |
| A new value for "none", such as 0, 0, with the 229 rows rewritten, and 1, 1 for the typed ratio | An old server or tab still writes 1, 1 for "no ratio", now a restriction nobody asked for. An old server reads 0, 0 as a ratio to enforce. The rewrite has to be undone in a rollback |
| Keep 1, 1 as none, and mark a typed one in a new column | An old build shows such a post as today, also when its list has a ratio, which is better than here. But its saves don't clear the mark: typed 1 for 1, then changed and removed on the old build, or a new post saved onto the same row, and the restriction is back when the new build is. The new build also fails on every read of Trade until the migration has run, and six reads and their types change |
| No migration: 1, 1 as the typed ratio and null, null as none | Loses "said none", so a removed ratio brings the list's back, and it needs the rewrite above |
| No migration: a pair nobody types, such as 99, 99, or an unused flag of the row | An old build enforces the pair, so it refuses every offer. A flag has a meaning elsewhere (`takes_swaps` is read by Trade), and an old save leaves it behind |

**Is there a way with no migration?** None that is as safe. All 9,801 pairs and null, null have a meaning for the build that is live, so any new meaning in these columns needs a value the check refuses today. The migration is one statement on a table of about 3,100 rows.

### 2. What a save carries

`ratio` of `savePostInputSchema` gains `typed?: true`: the ratio line was on the page. `postRatioSchema` itself stays as it is, since it is also the shape of answers.

| Sent | Stored |
| --- | --- |
| `{ give: 1, get: 1, typed: true }` | 1, null |
| `{ give: 1, get: 1 }`: the new composer with no ratio, and every tab from before | 1, 1 |
| Any other pair, with or without `typed` | The pair |
| No `ratio` | The stored columns stay; null, null for a Sell or Buy post, as today |

`ratioToSend` sends `typed` with every line, so it needs no rule of its own about 1 and 1. `ratioChanged` compares it too: a line at 1 and 1 on a post with none is now a change, so Save turns on and leaving asks.

- **A new page and an old server:** its schema drops the unknown field (checked), so 1 for 1 is stored as none. The owner sees no badge and can save again. Sending `"none"` instead of 1 and 1 would be clearer, but the old server refuses the whole save.
- **A tab from before, on a post at 1 for 1:** it gets `{ give: 1, get: 1 }`, shows the line, and any save of it sends 1 and 1 without `typed`. The post then has no ratio. The server can't tell that from Remove ratio in the same tab, and losing a ratio that shows nowhere any more is better than keeping one the owner removed.
- The same tab shows the badge "1:1" on Trade and works out what is missing on the offer page: both only read a pair.

### 3. Owners who open Add ratio and leave 1 and 1

The composer's line is enough, and nothing else is added:

- The fields, the badge "1:1", the line and Remove ratio appear together, on the press. Before this change nothing showed at 1 and 1.
- Focus goes to the first field, which the line describes, so a screen reader reads it too.
- The result shows on the post, one press takes it away, and 1 for 1 asks the least of all ratios.

*Instead:* opening the fields empty, or asking before Post, would slow down every owner who wants a ratio.

**An emptied field counts as 1,** as today, and turns into 1 when it loses focus. So an owner who empties both to be rid of the ratio gets 1 for 1, where it used to be none. The badge and the line say so at once, and Remove ratio is beside them.

### 4. The composer, case by case

| Case | What happens |
| --- | --- |
| A followed or copied list fills the line | No change: a list's own ratio is 2 to 99, so it never fills in 1 and 1. An owner who lowers a filled 1 and 2 to 1 and 1 now has 1 for 1; Remove ratio is the way to none |
| The line was opened before the list was picked | It stays at 1 and 1, as any typed line does. That was no ratio, and is now 1 for 1 |
| An old post with a ratio on both sides | No change: it sends no ratio. Set one ratio opens at 1 and the Has list's number, and typing 1 there gives 1 for 1 |
| Only Wants | The ratio is stored and the badge shows, as for any ratio. No offer is held to it, so the composer's line stays away |
| Edit post on one of the 229 | `says` is `"none"`, so Add ratio shows. Any other save stores 1, 1 again. Add ratio turns Save on |
| Sell or Buy | No line, and null, null |

`offersMeet` and `sideFollows` lose their case for 1 and 1, and the badge its condition. `isNoRatio` then has no reader in the web.

### 5. An objekt's own ratio of 1 beside 1 for 1

`ownRatioOf` stays as it is: a stored 1 counts beside any ratio it replaces, 1 for 1 included. The objekt shows "1:1", as an own 3 does beside a post at 1 for 3, and it is there when the owner moves the post to 3 for 1.

- The sum is the same with it or without: it adds 1.
- It makes one offer unclear that would else be clear: an objekt with its own 1 asked for with a give that has its own ratio. Such an offer is not refused, as for any own ratio.
- A stored 1 on a post with no ratio stays hidden, and shows once its owner sets 1 for 1.

*Instead:* dropping it at 1 for 1 needs a second rule in `ownRatioOf` and in `wantRatiosOf`, and Set ratio would seem to save nothing.

### 6. What is read at 1 for 1

No message changes: each sentence takes the two numbers and reads right at 1 and 1.

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Badge | 1:1 | 1:1 | 1:1 |
| The badge's name, the full side list, the list page (`ratio_post`) | Any 1 for 1 of yours | 제 것 아무거나 1개와 회원님 것 1개 교환 | こちらのどれでも1点と、そちらの1点を交換 |
| The list's Edit form, in words (`ratio_post_own`) | Any 1 of mine for 1 of theirs | 내 것 아무거나 1개와 상대 것 1개 교환 | 自分のどれでも1点と、相手の1点を交換 |
| The composer's line (`ratio_post_offers`) | Offers must give at least 1 for any 1 of yours, or pay a top-up. | 제안하는 사람은 내 것 1개당 1개 이상을 주거나 추가 금액을 내야 합니다. | オファーする人は、あなたの1点につき1点以上を渡すか、上乗せを支払う必要があります。 |
| Under You get, nothing picked or no sum | Any 1 for 1 of yours. | 상대 것 아무거나 1개와 내 것 1개를 교환하는 조건입니다. | 相手のどれでも1点と、あなたの1点との交換です。 |
| Under You get, 3 picked and 2 given | These for 3 of yours. You give 2. | 이것들은 내 것 3개와 교환하는 조건입니다. 내가 주는 것은 2개입니다. | これらは、あなたの3点との交換です。あなたが渡すのは2点です。 |
| Above Send | They ask for 3 of yours. Add 1 more, or pay a top-up. | 상대의 조건은 내 것 3개입니다. 1개를 더 추가하거나 추가 금액을 내 주세요. | 相手の条件は、あなたの3点です。あと1点を追加するか、上乗せを支払ってください。 |
| The recipient's card, a sum | Your post: these for 3 of theirs. They give 2. | 내 게시물 조건은 이것들과 상대 것 3개의 교환입니다. 상대가 주는 것은 2개입니다. | あなたの投稿の条件は、これらと相手の3点の交換です。相手が渡すのは2点です。 |
| The recipient's card, no sum | Your post: any 1 for 1 of theirs. | 내 게시물 조건은 아무거나 1개와 상대 것 1개의 교환입니다. | あなたの投稿の条件は、どれでも1点と相手の1点の交換です。 |

An offer stores `ask_count` 3, or `ask_ratio_give` 1 and `ask_ratio_get` 1 where no sum can be told.

**"These for 3 of yours. You give 3." stays.** The page has no better rule to follow: under a post's ratio the line shows at, above and below what is asked, in the same words (`web-trade-offers`, Ratio lines on a post with no ratio only inform), also at 4 for 4 and for a set that wants its own size. The rule that shows nothing for an even swap is for posts that ask for nothing. Hiding it at 1 for 1 alone would add a rule for one ratio, and make the line come and go as picks with their own ratio are added. If it proves to be noise, it is so at every ratio, and a change of its own.

### 7. The sum at 1 for 1

`askOfPicks` and `missingUnderRatio` need no change. Run at 1 for 1 on `64be14793`, these are the rows for the tests:

| You get | You give | Asked | Missing |
| --- | --- | --- | --- |
| 3 | 2 | 3 | 1 |
| 3 | 3 | 3 | 0 |
| 2, and one at own 10 | 3 | 12 | 9 |
| one at own 1 | 0 | 1 | 1 |
| 3 | 1 that the Want has at own 3 | 1 | 0 |
| one at own 1 | 1 that the Want has at own 3 | no sum | 0 |
| a set of 4 with no number | 3 | 4 | 1 |
| a set of 4 that wants 6 | 4 | 6 | 2 |

## Risks / Trade-offs

- [1, null reads as a mistake to someone looking at the table] → A comment beside the check in `schema.ts` and in `postRatioOf`, and `packages/api/docs/trade.md`. A query by hand for "has a ratio" must add it.
- [An owner opens Add ratio, leaves it, and loses offers] → Decision 3. The count after 14 days shows how many posts use it.
- [Owners who typed 1 and 1 before think they have it] → Settled by the owner: nobody can tell who they are. Edit post shows them Add ratio.
- [A tab from before drops a 1 for 1 when it saves] → Rare, seen by the owner, and it errs to no block.

## Migration Plan

**Order:** the migration, then the web. The worker needs no deploy: no job reads or writes the columns.

1. **Migration,** by the owner. One new file from `bun run db:generate`, edited by hand; `20261230075631_post_ratio` is not touched.
   - `lock_timeout` of 1 s, then one `ALTER TABLE "trade_post"` that drops `trade_post_ratio_both` and adds it again, widened, under the same name. It locks this table alone. It is checked at once and not `NOT VALID`: the table is small, and every row passes.
   - If it gives up on its lock, run it again at a quiet time. It also runs on the local `prodcopy`.
   - The old build works on it as before: it writes nothing the old check refused.
2. **Web.** Until it serves everyone:
   - A 1 for 1 saved on a new server is no ratio to an old one: no badge and no block for those minutes.
   - A save that an old server answers stores 1, 1, so none.
   - If a new container starts before step 1, only a save of 1 for 1 fails, and nothing is stored.

**Rollback:** the old web image alone. The widened check stays. Posts typed 1 for 1 meanwhile:

- **Neither list has "Ratio for all" (nearly all):** they read as posts with no ratio. One saved again on the old build becomes 1, 1. The others are 1 for 1 again when the new build is back.
- **A list has one:** the old build reads the list's number, shows it on the tiles, and fills Edit post's line with it, so a save there stores a ratio the owner had replaced. To rule that out, set these rows to 1, 1 right after the rollback. It is a write to production, so the owner runs it or allows it for that run:

  ```sql
  UPDATE trade_post tp SET ratio_get = 1
  WHERE tp.ratio_give = 1 AND tp.ratio_get IS NULL
    AND EXISTS (SELECT 1 FROM lists l
      WHERE l.id IN (tp.lead_list_id, tp.want_list_id) AND l.ratio IS NOT NULL)
  RETURNING tp.id
  ```

  When the new build is back, those posts stay without a ratio until their owners set one. That is the safe side, and there should be very few.

## After the deploy

- Read-only: `trade-post-drift.ts` finds nothing new, before the migration and after the web.
- Read-only, after the migration and before the web: no post holds 1, null.
- On production, only looking: Add ratio shows "1:1" and the line at 1 and 1 at 390 and 1280 px, without saving; one of the 229 shows no badge, and Add ratio in its composer.
- With the owner's yes for a test post and offer: a post at 1 for 1, a short offer refused, and one with enough sent.
- Read-only, after 14 days: posts at 1 for 1 (`ratio_give = 1 AND ratio_get IS NULL`), and how their first offers ended.
- Sentry: no new error from `savePost`.
