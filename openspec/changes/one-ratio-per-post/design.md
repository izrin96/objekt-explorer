# Design

`api/` is `packages/api/src/`, `list/`, `trade/` and `offers/` are under `apps/web/src/features/`. Line numbers are at `11f3de16e`: find the code by name.

## Context

- A ratio lives in three places today: `lists.ratio`, `list_entries.ratio` and `list_rule.ratio`, each 2 to 5 by a check. A post is a `trade_post` row naming a lead list and an optional want list. It has no ratio of its own.
- The feed joins the three into one number per entry: `coalesce(entry, rule, list)` in `computePostEntries` (`api/services/trade/feed/entries.ts:197`). So a list's ratio is repeated on each of its tiles.
- The offer side does the same: `allowedEntries` (`api/services/offer/core.ts`) and the picker (`picker/index.ts`, `picker/shared.ts`) read `entry ?? list`. `askOfPicks` (`api/schemas/offer-ask.ts`) makes the sum for both the builder and the stored offer.
- Matching, ranking, counts and alerts read no ratio, and neither does the worker. This change keeps that.
- **This change is built in two parts, around `name-cancelled-offer-objekt`.** That one ships in two steps, each merged alone. The first, the names, is merged, with its only migration, so this one's is numbered after it. The second, Fix this offer, is web and server code in the offer area.
  - **Now:** the database, the rules in one place, posts and lists, the composer, Trade (task groups 1, 2, 3, 5, 6 and 7). The offer code keeps today's behaviour, and is changed only where it would not compile.
  - **After the second step is merged:** the offer server, the offer screens and the review of the whole (groups 4, 8 and 9). They share the builder, the offer card and the offer docs with it (Decision 10).
  - **Nothing goes live between the two.** With the first part alone, an offer on a post with a ratio would show no line for it. So the branch is merged once, after the last group.

## Goals / Non-Goals

**Goals:** one place to set a post's deal; one pattern of words, "this for that many of yours"; one sum for builder and server; old posts that read right without their owners.

**Non-Goals:** see the proposal. Also not here: removing `lists.ratio`, which a list in no post still uses.

## Where each choice comes from

| Settled by the owner (2026-12-30) | Defaults chosen here (the owner may change them) |
| --- | --- |
| One line per post, behind Add ratio; an objekt's or rule's own ratio replaces it | Two columns on `trade_post` (Decision 1) |
| The words, all in one pattern (Decision 9) | Old posts are filled by a script, a day after the web is live (Decision 2) |
| Up to 99, as typed; 1 and 1 is none | 1 may be an objekt's own ratio, "one for one" (Decision 4) |
| A sum when picks divide evenly, else the ratio alone; never enforced | "Evenly" counts the post's first number (Decision 6) |
| A set ignores the post's ratio | Swap posts only (Decision 3) |
| A list in a post points to it; one in no post keeps Ratio for all | A list's own number sleeps while its post has spoken (Decision 5) |
| One side set becomes the post's ratio; both sides stay until edited | "Edited" means Set one ratio, not any save (Decision 3) |
| The post's ratio is one badge, "2:1", at the row's arrow; no line about own ratios anywhere | Where it goes on a post with one strip (Decision 8) |
| Tiles with their own ratio come earlier in the strip | Not where a list's ratio is on every tile (Decision 8) |
| An objekt given at its own ratio has a chip, and a line when it is the only one; old posts are filled after the web is live | The chip shows on posts with no ratio too (Decision 6) |

## Decisions

### 1. The post's ratio is two columns on `trade_post`

`ratio_give` and `ratio_get`, `smallint`, both null or both 1 to 99. The row already holds what belongs to the post and not to a list (`name`, `open_to_offers`), and keeps it when the post is taken off Trade and posted again.

| Stored | Means |
| --- | --- |
| null, null | Never said: the post reads its lists' ratios, as today |
| 1, 1 | Said: no ratio |
| anything else | Any `give` of the owner's for `get` of the other's |

Two meanings of "none" are needed: without 1, 1, removing the ratio from a post whose list has its own would bring the list's back.

One pure helper, `postRatioOf(row, leadType)` in `api/schemas/trade-ratio.ts` (the web can't use `api/lib/*` at runtime), is the only reader. It answers `null` (never said), `"none"` or `{ give, get }`, and treats a sale lead or a want lead closed to swaps as never said, whatever the columns hold, so a post the old build switches to Sell can't show a stale ratio.

*Instead:* writing `lists.ratio` on both sides can't hold 3 for 1 with one number per list. A ratio on the lead list alone would follow a shelf list out of its post.

### 2. Old posts are filled by a script, after the web is live

**What it fills.** Every row whose `ratio_give` is null, with a have lead or a want lead open to swaps, on Trade or not: exactly one side with a ratio in force becomes (1, N) from the have list or (N, 1) from the want list. A want list closed to swaps counts as having none, since its ratio never showed. Both sides, or neither, stay null. Sell and Buy posts are skipped. `lists.ratio` is not touched.

**When.** Not in the migration, which runs before the new web. In that gap an owner on the old build can still press Ratio for all, which writes `lists.ratio`, and a post filled already would keep the old number. So the migration adds columns only, and the fill waits until the new web serves everyone. Until then a null post reads as today (Decision 1), so nothing on the site needs the fill to hurry.

**At least a day after the deploy,** because a tab opened before it keeps the old buttons. On an unfilled post, a press there still changes what the post says. On a filled one it only changes the list's own number, which sleeps. A day leaves few such tabs; the few that remain lose that one press, and the composer shows the owner the true ratio.

**The owner always wins.** The new web writes both columns whenever it saves a Swap post's ratio, (1, 1) for "none" included, and the fill's `UPDATE` tests `ratio_give IS NULL` on the row it writes. A save that commits while the fill waits on that row is therefore kept too.

**A script, not a later migration:** `apps/worker/src/script/fill-post-ratios.ts`, in the pattern of `fix-transferability.ts` there.
- A dry run by default, on a connection that must be read-only: it prints how many posts it would fill from each side, how many have both sides, and a sample. `--apply` writes, in one transaction with a short `lock_timeout`, and writes the ids and values to a new file. Running it again changes nothing.
- `--undo <file>` sets the rows of that file back to null, only while they still hold the filled values, and is a dry run too without `--apply`. The rollback needs it.
- A migration can do none of these. It would also have to be held back in git until the web is live, since the migrate app runs every pending one at once.

`trade_post` rows are read from the database on each request, and the cached entries hold no post ratio, so the fill needs no cache cleared. It bumps nothing.

*Instead:* working it out on every read needs both lists' ratios in the feed, the list page, the offer rules and the composer, for ever.

### 3. Which posts have the line, and the composer

| Post | Line | Why |
| --- | --- | --- |
| Swap: Has, Wants or both, also with "I'd also pay" | Yes | Objekts for objekts is its deal |
| Sell, also when it takes swaps | No | Its deal is a price. "Any 3 for 1" beside "$5" would say two deals |
| Buy | No | It pays money and gives no objekt |

- **Place.** Above the sides in `trade/composer/preview.tsx`, since the deal spans both. `ListRatioControl` goes, with its line in `PickedSide`. The line is a new small component, `RatioLine`, made of the existing `NumberField` (as `list/set-terms-field.tsx` uses it) inside a message rendered by `MessageMarkup`, so that Korean and Japanese put the numbers where their grammar needs them.
- **State.** Typed state of the page, like the name and Open to other offers (`composer/page.tsx`): sent with Post or Save, part of `saveUnchanged` and of the leave dialog.
- **What a save sends.** `ratio?: { give, get }` on `savePostInputSchema`. Absent keeps the stored columns, as an absent `name` does, which is what an old tab sends. The new composer sends it whenever the line is offered, (1, 1) for none, except on an old post with both sides set whose owner did not touch it. `savePost` stores null for a Sell or Buy post. Saving a ratio bumps nothing.
- **A followed or copied list** with its own Ratio for all fills an untouched line; Has wins when both have one. The owner sees it before Post.
- **An old post with both sides set** shows each side's ratio in words on its side, and Set one ratio in place of Add ratio, which opens the line filled from Has. Any other save leaves both. The owner said "until the owner edits": a rename should not change a deal.
- **Wants of a Sell post that takes swaps** may still go by its list's Ratio for all, and a list made in the composer has no page to clear it on. So the composer shows it in words with Remove, and offers no way to add one.

### 4. Ranges, and 1 as an objekt's own ratio

`lists.ratio` becomes 2 to 99. `list_entries.ratio` and `list_rule.ratio` become 1 to 99. The set's number stays 1 to 200.

1 is new for an objekt: on a post at "any 3 for 1", "Lynn goes one for one" needs a stored value apart from "follows the post". The web saves 1 only where there is a ratio to follow, and saves none otherwise, so an owner who types 1 to clear a ratio gets no surprise when the list later gets one. Readers drop a stored 1 when there is nothing to follow.

`TRADE_RATIOS` goes. `tradeRatioSchema` becomes 1 to 99, and a second schema of 2 to 99 is for `lists.ratio`. `ratio-picker.tsx` becomes a number field in a sentence. An empty field means "follow".

### 5. A list's own ratio sleeps while its post has spoken

`listRatioInForce(list, post)`, pure, beside `postRatioOf`: the list's ratio, unless the list is on Trade in a post whose ratio is `"none"` or a pair, then null. The list page, the Edit form, `writeCopy`, `planCopyInto`, the CSV export, the import and `memberWants` all take their "list ratio" from it, so they can't disagree.

- **Post deleted, taken off, or the list leaves it:** nothing to do. The list's number was never changed and applies again. The post's ratio goes with the row, or waits on it for Post again.
- **List with a ratio put in a post:** it fills the line (Decision 3), and sleeps after Post.
- **Edit form** of a list on Trade in a Swap post: no field, the post's ratio in words, and the form's Edit post. For a post that has never said its ratio, the list's own in words instead. A list in a Sell or Buy post keeps the field.
- `GET /lists/{slug}` gives `ratio` (in force) and `postRatio`. `toPublicList` (`api/services/list/read.ts`) already reads the rows that hold the list.

*Instead:* clearing `lists.ratio` at Post would delete what the owner typed, and leave nothing for a list that outlives its post.

### 6. The sum

`askOfPicks` stays the one function. `PostAsks` of a have post gains `ratio: { give, get } | null`, and a pick's `ratio` is its own, or its list's in force.

For a post at any G for T, over the picks that can be sent:

| Pick | Adds |
| --- | --- |
| `n` copies that follow the post, together | `n / G × T`, when `n` is a multiple of G |
| A copy under You get with its own ratio R | R |
| A set with a number | That number |
| A set with none | Each objekt's own ratio, or its list's "Ratio for all" where that applies, else 1. Never the post's |

- **Example the owner asked for:** any 2 for 1, Lynn at 2. Two ordinary objekts and Lynn come to 1 + 2 = 3.
- **"Evenly" means a multiple of G,** not that `n × T / G` is whole. At "any 4 for 4", two picks would come to 2 by the second test, but the owner wrote 4 for 4 to swap in fours.
- **The ratio alone, with no sum:** `n` is not a multiple of G; an any-serial pick covers copies with different ratios; a give has its own ratio on the Want (two prices for one deal, and nothing says which wins), and then You give says what it goes for, below; the Want's ratios can't be read; nothing is picked yet.
- **No line:** only sets with no number and no ratio are picked. A sale or Buy post, no post, or a counter, as today.
- A post with no ratio, or an old one with both sides set, behaves as today, with "3 of theirs for this one" under You give.

**What a give goes for.** The builder already reads the Want's ratios for the gives (`wantRatios`, `giveWantedOptions`). With "Any 2 for 1 of yours." alone, a sender whose Xinyu goes for 3 would never learn it and might ask for 2. So:

- **Chip.** A give the Want has at a ratio carries "3:1" on its tile in `SideColumn`, which today passes a badge for You get only. Its words name the objekt, "3 of theirs for your Xinyu 318Z", since "mine" would be the wrong person here.
- **Which copies.** Those the want count covers, in the order `giveMarks` counts them: a copy that reads "They want 1" has no chip. Gives are always single copies, so one tile is one objekt.
- **Line.** On a post with a ratio, the same words under You give when exactly one sendable give has the chip. So the builder can now show a line on each side: `builderAskText` returns one per side, and `useHeldAsk` holds the pair.
- **On a post with no ratio the chip shows too.** "4 of theirs for these." doesn't say which of two objekts goes for 3. When You get carries a ratio as well there is no line at all, and the chip is then the only thing that tells the sender. You get's chips already show on such posts, so one rule covers both sides. The naming line stays off there: "3 of theirs for this one. You ask for 1." already says it.
- On a post with a ratio, `wantRatiosOf` returns own ratios only, 1 included. On others it returns what it does today.

**The server must read the Want more often.** `askAtSend` reads its ratios only when a pick under You get carries one (`mayHaveRatiosOnBothSides`). On a post with a ratio it must read them whenever something is given, or it would keep a sum where the builder showed none.

The result gains a kind, `{ kind: "ratio", give, get }`. It carries no count of what the sender gives, since a count beside a ratio that did not divide invites a sum that isn't there.

### 7. What an offer keeps

`ask_count` keeps the sum, as today. Two new nullable columns, `ask_ratio_give` and `ask_ratio_get`, keep the ratio when there is no sum. Checks: both or neither, each 1 to 99, and never beside `ask_count` or `ask_currency`. The offer's view carries it to the recipient only, as `askRatio` beside `ask`. It is not a third kind of `ask`, because a tab opened before the deploy takes every kind it doesn't know for money and crashes on it. Offers sent before read `ask_count` with the new words.

*Instead:* reading the post when the card opens would show today's ratio on last week's offer, which `offer-shows-the-ask` set out to avoid.

### 8. How a post shows it

Sentences were built and tried first. On the page they were long and far from the objekt they were about: on a wide screen they repeated the chip on the tile, and on a phone "Marked objekts have their own ratio" pointed at tiles hidden behind "+N".

- **One badge.** `PostRatioBadge` (`trade/trade-row.tsx`) reads "2:1" in the look of a tile's chip, with the words as `title` and accessible name. `TradeSides` puts it with the arrow: beside it below `@3xl`, under it from there. It takes no more height than the line it is on.
- **One strip,** also when a filter mutes the other: the badge alone under the tiles, or at the start of `OfferRuleNote` when the strip is Want.
- **The first number is the owner's,** as on the chips: "1:10" on a have tile, "3:1" on a want tile. `assemblePost` always builds the sides as have, sale, want, and a post with a ratio has no sale side, so on a wide screen that number is on Have's side too. Tests pin both.
- **Width, measured.** A badge is 28 px wide at "2:1" and 43 px at "99:99". Under the arrow it takes less than two numbers around it did, so at a feed of 48rem a side keeps 7 places at "2:1" and 6 at "99:99".
- **Own ratios are told by their chips,** and nothing else. So that a chip is not hidden behind "+N", tiles with their own ratio come early: matches, then near matches, then the rest, and in each the own ratios before the others, newest first. The strip and the "+N" sheet share the order (`rankedStacks`). On a side whose list's ratio is on every tile (a post that never said its own, a Sell post's Wants) nothing stands out, so the order stays by rank and age.
- **Old posts with both sides set** keep the plain arrow and a chip on every tile.
- **The "+N" sheet** (`side-items-sheet.tsx`) has no arrow and room for a line, so it says the post's ratio in words under its title.
- **Same words for everyone.** They are the owner's words to a reader, so the owner sees on Trade what others see. On the owner's own list page and in the composer the words turn round: "This one for 2 of theirs".
- **Server.** `FeedEntry.ratio` becomes the entry's or rule's own, and the list's moves to the list's columns, applied in `assemblePost` and `fullSide` only for a post that never said its ratio. The cached entries change meaning, so their key goes from `trade:post:7` to `trade:post:8`. The order is worked out after the cache is read, so it needs no new key.

Every place that shows or carries a ratio:

| Place | After this change |
| --- | --- |
| Browse, For you, person page, post page | One badge; chips for own ratios only, and those tiles first |
| "+N" sheet | The post's words under the title; the same chips and order |
| Rule tiles | A chip for the rule's own ratio |
| Your posts, chat post card, share image, alerts, Discord | Nothing, as today |
| Composer preview, All objekts | The line; chips for own ratios only |
| List page | Post's words with a link, or chips as today for a list in no post |
| Copy as new list, Keep a copy | Own ratios, and the list's number while in force. Never the post's |
| Copy from a list into a side | Own ratios; Ratio for all fills an empty line, where today it was written on each entry |
| CSV | `ratio` stays one number: own, else the list's in force |
| Import | 1 to 99; blank follows |
| Market | Nothing, as today |

### 9. The words

English is settled for the first six rows. The rest follow the same pattern. Korean and Japanese are drafts for the meaning, and a native reader has not checked them. The composer's rows, and the same words on a list, changed after the release: a field now asks for what the owner gives or gets, "I give [2]" and "For this one, I get [2]" (`ratio_form_*`).

| Where | English | Korean | Japanese |
| --- | --- | --- | --- |
| Trade, the post (the badge's name, and the "+N" sheet) | Any {give} for {get} of yours | 제 것 아무거나 {give}개와 회원님 것 {get}개 교환 | こちらのどれでも{give}点と、そちらの{get}点を交換 |
| Trade, an objekt's own ratio (its chip's name) | {name} for {n} of yours | {name}, 회원님 것 {n}개와 교환 | {name}と、そちらの{n}点を交換 |
| Trade, the same on Want | {n} of mine for your {name} | 제 것 {n}개와 회원님의 {name} 교환 | こちらの{n}点と、そちらの{name}を交換 |
| Composer, the post | Any [2] of mine for [1] of theirs | 내 것 아무거나 [2]개와 상대 것 [1]개 교환 | 自分のどれでも[2]点と、相手の[1]点を交換 |
| Composer, one objekt | This one for [2] of theirs | 이것 1개와 상대 것 [2]개 교환 | これと、相手の[2]点を交換 |
| Composer, one wanted | [2] of mine for this one | 내 것 [2]개와 이것 1개 교환 | 自分の[2]点と、これを交換 |
| Composer, several | Each of these for [2] of theirs | 선택한 것 각각을 상대 것 [2]개와 교환 | 選択したものそれぞれと、相手の[2]点を交換 |
| Composer, a rule | [2] of mine for one of these | 내 것 [2]개와 이 중 1개 교환 | 自分の[2]点と、この中の1点を交換 |
| Trade, a rule's own ratio (its chip's name) | {n} of mine for one of these | 제 것 {n}개와 이 중 1개 교환 | こちらの{n}点と、この中の1点を交換 |
| Composer buttons | Add ratio / Remove ratio / Set one ratio | 비율 추가 / 비율 제거 / 비율 하나로 설정 | 比率を追加 / 比率を削除 / 比率を1つにする |
| Builder, a sum | These for {n} of yours. | 이것들은 내 것 {n}개와 교환하는 조건입니다. | これらは、あなたの{n}点との交換です。 |
| Builder, one pick | This one for {n} of yours. | 이것은 내 것 {n}개와 교환하는 조건입니다. | これは、あなたの{n}点との交換です。 |
| Builder, no sum | Any {give} for {get} of yours. | 상대 것 아무거나 {give}개와 내 것 {get}개를 교환하는 조건입니다. | 相手のどれでも{give}点と、あなたの{get}点との交換です。 |
| Builder, under You give | {n} of theirs for these. | 이것들은 상대 것 {n}개와 교환하는 조건입니다. | これらは、相手の{n}点との交換です。 |
| Builder, one give at its own ratio | {n} of theirs for your {name}. | 내 {name}의 조건은 상대 것 {n}개와의 교환입니다. | あなたの{name}は、相手の{n}点との交換です。 |
| The chip on a give | {n} of theirs for your {name} | 상대 것 {n}개와 내 {name} 교환 | 相手の{n}点と、あなたの{name}を交換 |
| Recipient's card, a sum | Your post: these for {n} of theirs. They give {m}. | 내 게시물 조건은 이것들과 상대 것 {n}개의 교환입니다. 상대가 주는 것은 {m}개입니다. | あなたの投稿の条件は、これらと相手の{n}点の交換です。相手が渡すのは{m}点です。 |
| Recipient's card, no sum | Your post: any {give} for {get} of theirs. | 내 게시물 조건은 아무거나 {give}개와 상대 것 {get}개의 교환입니다. | あなたの投稿の条件は、どれでも{give}点と相手の{get}点の交換です。 |
| Import problem | Ratio must be 1 to 99 | 비율은 1~99여야 합니다 | 比率は1〜99で入力してください |

"You give 2.", the top-up endings, "Ratio for all" and "Set ratio" keep their strings. `ratio_me_you` and the "ask", "give" and "wants" ratio strings go. A set's label, "Set of 4 · wants 6", is an earlier decision and stays.

### 10. Beside `name-cancelled-offer-objekt`

- **A fix is a new offer, not a counter,** so it reads and keeps the post's ratio like any other. When it answers the partner's offer it has no post until a new ask, so it has no ratio line until then.
- **An empty side in a fix speaks inside its own box** in `SideColumn`. The ratio line stays where the ask line is, under the box. With nothing under You get, both can show: "You get nothing in this offer now. Add a replacement or money." in the box and "Any 3 for 1 of yours." under it. They say different things, and that plan's rule that no other line repeats the box holds.
- **The announced region is that box only.** The ratio lines stay outside it, so they are not read out with it.
- Its lines about who ended an offer and this plan's line about what was asked sit on the same full card. This plan changes the words and kinds of its own line only.

## Risks / Trade-offs

- [An owner of a one-sided post finds a ratio they never set on the post] → It says what their chips said. Remove ratio takes it away.
- [Two numbers, `lists.ratio` and the post's, can drift] → One helper decides (Decision 5), and the list's number shows nowhere while it sleeps.
- [`/api/v1` clients that read `ratio` on items see it absent where a list's ratio was repeated] → The post carries `ratio`. The field was always optional. The changelog stays untouched unless the owner asks.
- ["Mine" and "yours" on the owner's own post] → They read what visitors read. The alternative is a second set of words on the same page.
- [A badge's `title` can't be reached by touch, so its two numbers may be read the wrong way round] → The owner's number is first everywhere, as on the chips. The "+N" sheet and the offer builder say it in words.
- [Between the web and the fill, old one-sided posts look as before while new ones have the badge] → About a day, and both are right. The composer already shows the line for the old ones.
- [Raised numbers invite asks nobody meets] → Shown, never enforced, and it ranks nothing.

## Migration Plan

1. **Migration,** by the owner. One file, columns and checks only:
   - Set `lock_timeout` to 1 s, take `lists` first, then the other tables with `NOWAIT`, so it gives up instead of queueing readers. Run it again at a quiet time.
   - Add the two columns to `trade_post` and to `offer`, with their checks.
   - Replace the three range checks. The new ones are `NOT VALID`: every row already passed the narrower one, and a scan of `list_entries` would hold the lock.
   - It also runs on the local `prodcopy`.
2. **Web.** The old build works on the new schema: it names none of the new columns and writes 2 to 5, which the wider checks take. Every old post is null, so both builds show it as today, also while they run side by side.
3. **Worker:** no deploy. The script runs from a checkout.
4. **Validate the three checks,** at any quiet time after step 1, one statement at a time and each its own transaction, with a short `lock_timeout`:
   ```sql
   ALTER TABLE lists VALIDATE CONSTRAINT lists_ratio_range;
   ALTER TABLE list_rule VALIDATE CONSTRAINT list_rule_ratio_range;
   ALTER TABLE list_entries VALIDATE CONSTRAINT list_entries_ratio_range;
   ```
   Reads and writes go on during the scan. It is not in the migration, or in a second one beside it: the migrate app runs all pending files in one transaction, so the scan would run under the lock step 1 holds. Nothing depends on it, since a `NOT VALID` check already holds for every new write.
5. **Fill the old posts,** at least a day after step 2: the dry run, then `--apply` with the owner's approval, then the dry run again, which must find none (Decision 2):
   ```sql
   WITH sides AS (
     SELECT tp.id,
            CASE WHEN lead.list_type = 'have' THEN lead.ratio END AS have_ratio,
            CASE WHEN tp.match_have THEN
              CASE WHEN lead.list_type = 'want' THEN lead.ratio ELSE want.ratio END
            END AS want_ratio
     FROM trade_post tp
     JOIN lists lead ON lead.id = tp.lead_list_id
     LEFT JOIN lists want ON want.id = tp.want_list_id
     WHERE lead.list_type IN ('have', 'want')
   )
   UPDATE trade_post tp
   SET ratio_give = CASE WHEN s.have_ratio IS NULL THEN s.want_ratio ELSE 1 END,
       ratio_get = coalesce(s.have_ratio, 1)
   FROM sides s
   WHERE s.id = tp.id AND tp.ratio_give IS NULL
     AND (s.have_ratio IS NULL) <> (s.want_ratio IS NULL)
   RETURNING tp.id, tp.ratio_give, tp.ratio_get;
   ```

**Rollback:** the old web image alone, before or after the fill. The columns stay. `lists.ratio` was never changed, so old posts read as before; a ratio set only on the new line does not show until the web goes forward again. Own ratios above 5 still show, but can't be edited above 5.

**Going forward again after a rollback:** if the fill had run, an owner may have changed Ratio for all on the old build meanwhile, and the filled number would be the old one. So run `--undo` with the record and `--apply` first, deploy the web, then fill again a day later. A ratio an owner saved on the new line is not undone.

## After the deploy

- Before the fill, read-only: the dry run's counts, and no Sell or Buy post holds a ratio.
- After the fill, read-only: the rows filled equal the dry run just before it, less any an owner saved in between, and a second dry run finds none.
- Read-only: `pg_constraint.convalidated` is true for the three checks.
- Read-only: `trade-post-drift.ts` finds nothing new, before the migration, after the web and after the fill.
- Browse, a post page, the "+N" sheet, the composer and the offer page on production, signed out and signed in, only looking.
- `/api/v1/trade/people` carries `ratio`, and its page time is as before.
- Read-only, after 14 days: how many posts have a ratio, how many used the line, how many old posts still have both sides set, and how many one-sided posts are null again, from old tabs. If any, fill once more.
- Sentry: new errors from `savePost`, the feed, the list page and the offer page.
