# Proposal

## Why

A Special Grid takes one full edition of a member's First objekts (Basic for idntt) and gives a Special. Owners made about 600 grids a day before the reprint sale, 60% of them from profiles linked to an account here. Nothing on the site says which grids an owner can complete now, which numbers the next one needs, or which copies are left over. The Progress tab knows nothing of spares.

Route: `/@<nickname>/grids`, a new tab on the owner's own profiles.

## What Changes

- **A Grids tab**, beside Progress, shown only to the profile's owner. It lists every grid of tripleS, ARTMS and idntt the owner has a copy for, the easiest first. Grids with nothing usable wait behind a line at the end.
- **Each grid** shows its numbers with their counts, the missing ones marked, how many grids can be completed now, and the two Specials it can give. "Grids to plan" starts at one more than can be completed now, and the missing numbers and spares follow it.
- **What counts:** copies this one profile holds that can be transferred, physical and online together. A copy in a trade in progress is promised, so it counts for nothing. A copy locked on the site counts for a grid and is never a spare.
- **RS copies** count with the originals. Each number says how many are RS, and the grid says when it needs one, since that makes the Special an RS. "Leave RS out" counts originals only.
- **On the way:** a missing number that a trade in progress will bring is marked.
- **Add missing to want list**, one grid at a time: it raises each want to the number the plan needs and never lowers one. With Leave RS out on, it starts at Original.
- The tab uses the copies every profile page already loads. One small read is new: the owner's trades in progress.

No migration.

## Non-goals

- "Draft a post" from a grid: step 2, a later change. Which serial is the spare is settled there.
- Showing grids to anyone but the owner.
- Counting several linked profiles together, or saying that another linked profile holds a missing number.
- idntt's second tier, the Units.
- Saving the plan, past dates, adding the missing numbers of several grids at once, and a changelog entry.
- Any change to "Only extras" in the pickers. It counts other copies than a spare here does, on purpose (design.md, Decisions).

## Capabilities

### New Capabilities

- `web-grids`: the Grids tab: which grids exist, which copies count, what is ready, missing, spare or on the way, and adding the missing numbers to a want list.

### Modified Capabilities

- `web-profile`: the profile's tabs gain Grids for its owner, the one tab other visitors don't see.
- `web-lists`: adding a collection a want list already holds gains one exception, for the Grids tab.
- `web-want-versions`: the version chosen while adding starts at Original when it comes from the Grids tab with Leave RS out on.

## Impact

- `packages/lib`: the grid rules (numbers, sizes, rewards) as a new tested module. The worker's reprint rule takes its grid sizes from it.
- `packages/api`: a read of the caller's open trade legs (`offer.openLegs`), and one optional input on `list.addToList` (`topUp`). Neither is in the public API.
- `apps/web`: a route, a feature folder under `features/profile/`, the profile's tabs, and the Add to list dialog.
- Messages in en, ko and ja.
- `docs/objekts.md`: what a grid gives, measured on 2027-01-01.
