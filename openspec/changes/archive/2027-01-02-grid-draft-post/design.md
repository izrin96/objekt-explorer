# Design

## Context

See proposal.md for the motivation and `specs/web-grids/spec.md` for the behaviour. What the code does today:

- **The counts are there, the copies are not.** `planGrid` (`features/profile/grids/shape-grids.ts`) gives `spare` and `ask` per number. `buildGrids` sees every copy, the locks and the promises in one pass, then keeps only counts.
- **The composer's sides are saved at once.** `trade.startSide` makes a hidden post-only list, and with `with` puts a second one in the same draft. `list.addToList` fills it. Only Post writes a post.
- **`/trade/new` opens on a draft's slugs.** Continue in Your posts calls `useOpenComposer()` with the kind and the slugs. `resolveStart` (`composer/link.ts`) drops a slug that isn't among the account's lists, which the route reads from the cached `currentUser`, never stale by itself.
- **The server guards what it can:** adding to a bound list drops copies the profile no longer holds or can't transfer, and counts them. It knows nothing of locks or promises there.
- **Limits:** `startSide` takes from a budget of 30 an hour, shared with making and copying lists. `addToList` allows 60 a minute, `deletePost` 60 an hour. Neither posts nor entries of a list have a limit. So one account can make 15 drafts an hour.

## Goals / Non-Goals

**Goals:**

- The composer's code and its page stay as they are.
- Which copies go, and what happens when a step fails, are decided in pure modules with tests.

**Non-Goals:**

- One transaction on the server for the whole draft (see Decisions).
- A second read of the copies before drafting.

## Choices made as defaults

The owner can still change each of these. None is built yet.

1. **Which copy is the spare:** RS first, so the originals kept for the grid give an original Special; then the highest serial, as the offer builder picks. A copy too new to have a mark goes last, since nobody can yet tell the partner what it is. With Leave RS out on, RS copies are not spare, as today. The tab names no serial.
2. **When the button shows:** at least one spare and one number to ask for. With only missing numbers, Add missing to want list covers it.
3. **The post:** Swap, Has bound to the tab's profile, wants as in Add missing to want list. No ratio, name or description.
4. **One grid at a time.**

## Decisions

### The tab makes the draft, then opens it like Continue

Four calls, one after the other, all existing:

1. `trade.startSide` for Has, with the profile's address;
2. `list.addToList` on it, with the token ids;
3. `trade.startSide` for Wants, `with` the first slug;
4. `list.addToList` on it, with the slugs, `skipDups` and `topUp`, as Add missing to want list sends them.

Then `currentUser` is read again, and `useOpenComposer()` opens `{ kind: "swap", have, want }`. Its `from` is the Grids address as it is then, so Post and Cancel return to the tab as the owner left it.

Inputs come from the helpers the composer and the dialog use: `startSideInput` with `EMPTY_SIDE` and the address (`composer/side-draft.ts`), `toSource` and `addToListInput` (`features/list/add-to-list-source.ts`). So a draft's settings are those of a side started by hand: serials shown, "Remove objekts I get in a trade" on.

*Not chosen:* objekts in the composer's address or state. The composer has no unsaved objekts: each side is a list from its first objekt. *Not chosen:* one new procedure in one transaction. It would save three round trips and the clean-up below, but adds an API for one button. Worth it only if failures halfway turn out to be common.

### The lists must be read before the page opens

`resolveStart` would otherwise drop both slugs and open an empty New post. So the re-read is awaited, as part of the attempt: `invalidateQueries` on `currentUserOptions.queryKey` with `throwOnError`, which also cancels a read already under way from before the lists existed. When the connection drops, that call can end without an error and without the lists, so `makeDraft` also checks that both slugs were read. Whatever the outcome, `currentUser` and `orpc.trade.key()` are refreshed at the end, so Your posts and its Continue are right also when the owner left the tab or the clean-up failed.

### `pickSpares` in `shape-grids.ts`

`buildGrids` keeps, on each number, one pool per collection: its usable, unlocked copies (token id, serial, version) and how many "any copy" promises it has. `GridCopy` gains `serial`, which the owned copies already carry. `pickSpares(number, leaveRsOut)` takes a number of `planGrid` and returns `spare` token ids:

- candidates are the pools' copies, only known originals with Leave RS out on;
- they are sorted RS, original, undecided, then by serial, highest first;
- they are taken in that order, at most `candidates - promised` from each pool, until there are `spare`.

**This always gives exactly `spare`.** For one collection with `u` usable copies, `l` of them locked and `p` promised, the tab counts `max(0, u - p)` and at most that many locked. The difference is `max(0, u - l - p)`, which is the pool's limit. `spare` is the sum of the counts less the larger of the plan and the locked ones, so it is never more than the limits together. The same holds over originals alone, where the promise is also taken off in full.

The limit per pool matters for a number held both online and as physical cards: a promise of any 103Z can't be met with a 103A.

The mark of a new copy is judged at the time the copies were read, as the counts are.

### `draft-post.ts`: the sequence, with the calls handed in

`makeDraft(calls, input)` runs the four calls and returns the two slugs and how many copies were left out (sent less added: the list is new, so none can be there already). `calls` holds `startSide`, `addToList`, `deletePost` and the re-read of the lists, so a test can make any of them fail.

- **Any failure after the first list exists** calls `deletePost` with its slug, which deletes the whole draft, and passes the first error on. A failing `deletePost` is swallowed: the draft is then in Your posts.
- **Nothing added to Has** is a failure of its own kind, before Wants is made.

Deleting is safe: the draft is seconds old, holds only what this press put there, and was not opened from here (see Risks for a second tab). *Not chosen:* keeping the half and going on from it at the next press. The tab would have to remember it across reloads, and the counts may have changed.

### The button and its state

`useDraftPost` (`use-draft-post.ts`) is one `useMutation` around `makeDraft`, held by `GridList`. It outlives a closed grid and a turned Leave RS out, so closing and reopening a grid can't start a second draft. The mutation also waits for the composer to open, so the button stays busy until it is there; once the owner has left the tab, it doesn't open it. The refresh runs at the end either way.

`useStartSide` and `useAddToList` are not used: each shows its own error ("Couldn't start this side"), refreshes after its own call, and together they have no one pending state.

The button is `Button`, `outline`, `size="sm"`, with `loading`, after Add missing to want list in the same wrapping row. The row's vertical gap goes from 1 to 3: a small button's touch area is 44 px high, and at 4 px apart two stacked ones overlap. Both buttons read one `wantOnly` object, so they can't ask for different things.

`loading` disables the button, which can drop its focus. After a failure `focusIfLost` (`lib/a11y.ts`) puts it back, or on the grid's row when no spare was left, since the counts are then read again and the button may go.

### Stale counts

The tab drafts from what it shows. Trades in progress are refreshed by the live channel and on focus. Copies can be 5 minutes old, and the server drops what has gone. In that case the tab marks `objekts.ownedCopies` of the address as stale, as `use-counted-legs.ts` does, and reads it again; a newer such read stops an older one. A lock set in another tab, or a promise made in the same second, can slip through; the composer is where the owner checks.

## UI words

Korean and Japanese are drafts that no native reader has checked. The reason under an error is the site's own (`refusalText`), which says to try again when none is known.

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `grids_draft_post` | Draft a post | 게시물 초안 작성 | 投稿の下書きを作成 |
| `grids_draft_error` | Couldn't draft this post | 게시물 초안을 작성하지 못했습니다 | 下書きを作成できませんでした |
| `grids_draft_left_out` | Left out, no longer yours or can't be sent: {count} | 보유하지 않거나 보낼 수 없어 제외했습니다: {count}개 | 手元にないか送付できないため除外しました：{count}枚 |

With some left out, the last one is the title of an info toast. With none left, it stands under the error. A success has no toast: the composer opening says it.

## Overlap with `composer-fixes`

That change is unmerged and rewrites much of the composer. This one edits none of its source files and no requirement it touches. What they share:

- **Imported, not edited:** `startSideInput` and `EMPTY_SIDE` of `composer/side-draft.ts`. There a side's currency starts at null in place of an empty text. The call here spreads `EMPTY_SIDE`, so it fits both.
- **`apps/web/messages/*.json`:** other lines. The new keys go beside `grids_add_missing`.
- **`apps/web/docs/trade.md`, Post composer:** both edit the section, on lines that don't touch.

Either can merge first.

## Risks / Trade-offs

- [Cancel leaves a draft nobody asked to keep: the composer asks before leaving only when something changed on it] → The same as Continue. Your posts lists it with Delete post, and it is not on Trade and sends no alerts.
- [Pressed on many grids, drafts pile up, and they share the hour's budget with new lists] → 15 an hour is far above one person's checking. The refusal asks to wait a moment.
- [A call hangs, the owner finishes and posts this same draft in a second tab, and then the call fails: the clean-up deletes that post] → Accepted. It takes a hung request and a finished post within it. `deletePost` has no drafts-only form.
- [The answer to the first call is lost, so its slug is unknown] → One empty "Not posted yet" stays in Your posts.
- [Four calls in a row feel slow far from the server] → The button shows it is busy. Measured in task 2.2; over 2 seconds locally is a bug, not the network.
- [Serials of an online and a physical objekt are compared as if alike] → Only for a number held both ways. The owner sees both in the composer.
- [The same spare offered in two drafts or posts] → Already so for any copy on two lists. An accepted offer reserves it, and the tab then stops counting it.
- [Keeping a pool per number for a holder of 110,000 copies] → Only usable, unlocked copies of grid numbers are kept. Timed in task 1.1.

## Migration Plan

One deploy of the web, nothing else. To roll back, deploy the version before; drafts already made stay in Your posts.

## After the deploy

- The owner opens a grid on their own profile and looks whether Draft a post shows where it should, without pressing it. Pressing makes a draft on production and needs their yes.
