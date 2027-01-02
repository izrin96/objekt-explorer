# Proposal

## Why

An open grid on the Grids tab already says which copies are spare and which numbers are missing. To trade one for the other, the owner has to remember both, open New post, find each spare again and tick each missing number. The tab knows all of it, down to what is promised or locked.

Route: `/@<nickname>/grids`, for the profile's owner. It opens `/trade/new`, which does not change.

## What Changes

- **Draft a post**, a button in an open grid with at least one spare and one number to ask for. It opens the post composer on a Swap post: Has holds the grid's spare copies, Wants its missing numbers, less what is on the way.
- **Which copies are the spares** is settled: RS copies first, then the highest serial. The tab still names no serial; the composer shows them.
- **Nothing goes on Trade** until the owner presses Post. Until then the draft waits in Your posts as Not posted yet, as any post not yet posted does.
- **All or nothing:** when the draft can't be made whole, what was made of it is removed and the owner is told why. Spares that left the profile meanwhile are left out and counted.

No migration, no new API, no new way into the composer.

## Non-goals

- Several grids in one post.
- A ratio, a name or a description filled in.
- Choosing the spares on the tab, or showing their serials there. The composer does both.
- Finding and reusing an earlier draft of the same grid.
- Leaving out copies that are already in another post or an open offer. The tab counts them as usable today.
- Any change to the composer, to Add missing to want list, or to what the tab counts.
- A changelog entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-grids`: an open grid can draft a post, and which copies of a number are the spare ones is defined.

`web-trade-browse` has no delta: a draft made here is a post not yet posted like any other, and the composer opens on it as Continue does.

## Impact

- `apps/web/src/features/profile/grids/`: the choice of copies, the draft, the button.
- `apps/web/messages/`: three new texts in three languages.
- `apps/web/docs/trade.md`: one line on who else makes a draft.
- Calls used as they are: `trade.startSide`, `list.addToList`, `trade.deletePost`.
