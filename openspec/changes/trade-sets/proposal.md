# Proposal

## Why

Some owners trade objekts only together: "4 for 4", "$7.50 a set". The site can't say it, so they write it in notes: 153 of 954 owners on Trade (16%) do. People still ask for one objekt out of a set. On such posts those asks are declined 40% (sale) and 48% (have) of the time, against 32% and 37% overall.

## What Changes

- **Make a set.** On a have or sale list bound to a profile, the owner ticks 2 to 200 objekts and presses "Group as a set". The set takes one price on a sale list, or a number wanted on a have list. Both are optional.
- **Many at once.** The same button makes one set per member instead, each artist and season on its own. It lists every set by name, and what stays loose, before it writes.
- **One tile, named by its objekts.** A post shows the set as one tile, "Lynn A2 101Z–104Z" with "Set of 4 · $9.00" or "Set of 4 · wants 6" below, beside its loose objekts. An even swap reads "Set of 4". With no number, it wants what its objekts' own ratios add up to, as the offer page says.
- **Sets on the list page.** They stand in a block above the loose objekts, as they do on a post. Filters, search and Show my matches keep a set whole, and a set is ticked whole. All objekts in the composer shows them the same way.
- **The objekt that matched.** It is the front picture of its set, and ringed where the set is opened. An objekt opened from a set names the set and offers the whole of it.
- **Ungroup asks first.** It says how many sets it takes apart and that their prices or numbers are not kept.
- **All or nothing.** In the offer page, one tile adds and removes the whole set. The server refuses an offer that newly asks for part of one. The owner's own counter can still split it.
- **The numbers fit.** The set's price counts once in the asking total. Its number replaces its objekts' own ratios in "They ask 5 for these".
- **A missing objekt.** When an objekt of a set is gone, visitors no longer see the set. The owner sees "1 missing", which objekt it is, and picks "Keep as a set of 3", at the same price or another, or "Ungroup".
- **Copies keep sets.** Copy from a list, Copy as new list and Keep a copy carry a set when all of it is copied. Otherwise its objekts arrive loose, and the dialog says so.
- **Market.** An objekt in a set is no Market listing and sets no floor. It never hides the seller's ordinary listing of the same copy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: making, changing, fixing and copying sets.
- `web-trade-browse`: set tiles on posts and in the composer, and the missing line in Your posts.
- `web-trade-offers`: asking for a set, the refusal, the totals.
- `web-market`: sets stay out of every figure.
- `web-chat`: sets on post cards and objekt cards.
- `api-openapi`: additive set fields.

## Routes

- `/list/<slug>` and `/@<nickname>/list/<slug>`
- `/trade`, `/trade/for-you`, `/trade/@<handle>` and `/trade/@<handle>/<list>`
- the post composer
- `/trade/@<handle>/offer`
- `/market` and the Market tab, figures only
- `/messages/<id>`
- `/api/v1`: list entries, Trade feed, side items

## Non-goals

- "Can split", and "any 3 of these for one price".
- Sets on want lists or on lists with no profile.
- Sets in Market, in CSV files, in import, in Compare or in Discord text. Discord text, the CSV export and the changelog stay English and unchanged.
- A note on a set, a quote-your-own-price mark on one, or adding an objekt to one that exists.
- Changes to matching, want alerts or ranking. A hidden set can still count in a match chip.
- Requiring the number wanted: it only informs.

## Impact

- **Database:** one migration. A new table `list_bundle`, and a nullable `list_entries.bundle_id` with a partial index.
- **API:** four new `list` procedures, one optional field in an offer's asks, one new refusal code, additive outputs.
- **Web:** `features/list`, `features/trade`, `features/offers`, `features/chat`, and messages in three languages.
- **Worker:** a rebuild only, for the hourly price record.
- **Order:** after `buy-on-sale-posts` and `offer-shows-the-ask`. Then migration, web, worker.
