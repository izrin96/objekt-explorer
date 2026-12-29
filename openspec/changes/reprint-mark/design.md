# Design

## Context

See proposal.md for the motivation. Measured read-only on production on 2026-12-27 and 28:

| Online season 01 tripleS mints | 48 h before the sale | First 55 minutes |
|---|---|---|
| First and Double after a spin by the same address | 821 of 823 | 236 of 8,923 |
| The rest of them, several to one address in one transaction | 0 | 8,458 |
| Special after a spin | 26 of 38 | 10 of 163 |
| Special not after a spin, with a matching grid lock | 12 of 12 | 153 of 153 |

"After a spin" means within 10 minutes, before any pairing. Offline mints (127 in those 48 hours) are scans of physical objekts: they have old, reserved token ids and no spin or lock.

Cosmo's signed-in `/bff/v3/objekt-summaries` has `objekts[].metadata.variant`: `"REPRINT"` on Atom01 JiWoo 107Z #1270, bought in the sale, and `null` on originals. Public metadata, the mint event, `tokenURI` and the decoded mint calls have no such mark.

`transfer`, `objekt` and `transferability_update` already hold everything the rule needs.

The shop's product list and its schedule page give each season's First one day and the Doubles all five. In the first 23 hours, 1,327 different season 01 tripleS First and Double were minted with no spin before them, exactly the 1,327 tripleS ones the shop had on sale: 200 Atom01 First and 1,127 Double. So a mint outside its own sale is a late spin result, not a purchase, and gets no mark.

ARTMS has the same sale on the same days, which the first release missed; the rule covers it since 2026-12-29. In the 24 hours before the opening, all 159 online season 01 ARTMS First came after a spin and no Double was minted; in the first 34 hours, about 1,560 Double were. The rule run over those 34 hours marks 3,098 ARTMS objekts (1,552 Double and 1,399 First bought, 87 spun, 60 gridded) and leaves no Special undecided.

## Goals / Non-Goals

**Goals:** one answer per token, right for everyone and not only for connected accounts, and correctable.

**Non-Goals:** splitting a collection in two. Lists, Market, rarity and serials key on the slug, and Cosmo keeps one collection too.

## Decisions

### 1. A small table beside `objekt`, not a column on it

`objekt_variant` in the indexer database: `token_id` (primary key), `variant` (`reprint` or `original`), `source` (`sale`, `spin`, `grid`, `cosmo`) and `decided_at`. A column on `objekt` would have to join the Subsquid model, whose upsert writes back every column it loaded, and could undo the worker's write. The table holds reprints, plus an `original` row only where Cosmo overrules us. It is Drizzle-owned, in `packages/db/indexer-migrations/`.

It lives in the indexer database because every reader of a copy already queries `objekt` there.

### 2. One pass in mint order

`lib/reprint-rule.ts` is pure: given mints in time order, the spins, the locks, the reprints known so far and Cosmo's answers, it returns new decisions. An objekt depends only on ones minted before it, so one ordered pass settles chains (bought, gridded, spun, spun again).

`job/reprints.ts` runs every 5 minutes, under the job lock the others use:

1. Read online season 01 tripleS and ARTMS mints from the cursor to 15 minutes ago, 30 minutes at a time, through `idx_transfer_from_ts_id`.
2. Read those receivers' spins (`idx_transfer_from_ts_id` or `idx_transfer_spin_ts`), their other mints of the 20 minutes before (`idx_transfer_mint_to_ts_id`), and the locks (`idx_transferability_update_applied_at`).
3. Decide, upsert, and move the cursor. A run stops after 2 minutes and the next goes on from there.

The cursor is a Redis key named after the artists sold, so adding an artist starts a new one. Losing it starts again from the sale's opening, which is safe since the same facts write nothing. The 15 minutes are a margin: a mint's spin always comes before it, so a later mint never changes a pair. The job also stops a minute before the indexer's final block, or before the oldest transfer the indexer holds back, and does nothing when that block is over a day old: an RPC endpoint of the old chain answers for the same height with a time months back.

Measured on production, read-only, on 2026-12-28: the busiest half hour (6,200 mints, 123 grid blocks) takes about 230 ms in the database, plus one RPC call per block, five at a time.

### 3. Spins

`pairSpins` in `@repo/lib/spin-pairing` is reused as it is (`spin-reward-same-season`): a result has the artist and season of the objekt spun, and objekts that reach one address in one transaction are results only when each has a spin of its own. That keeps out the sale's bundles, of which 78 in 50 minutes landed within 10 minutes of a spin. A single objekt of the same season bought within 10 minutes of a spin that broke can still be paired with it; that is the known weak case, and Cosmo's answer corrects it where we have one.

A Special matched to a grid's lock (Decision 4) is left out of the pairing: in the first 22 hours one Special had both, eight objekts locked in the second it was minted and a spin 8 minutes earlier, and pairing it would also have taken the spin from its real result.

### 4. Grids

One transaction that made First objekts of the same owner, season, member and edition (`getCollectionEdition`) non-transferable, within 60 seconds. A grid takes one full edition: 8, 8 or 4 objekts. Time alone is not enough: of 248 tripleS grid Specials on 2026-12-26 and 27, the nearest lock was another edition's for 18, and 69 had several locks of their own edition, from people who grid one after another. Those are matched in time order, each lock once. 14 had no lock, all Divine02, which the sale does not touch. The lock and the mint share a transaction for only 14 of 153, so the hash is not the key. A lock's time is its block's, asked from the chain by RPC: `transferability_update.applied_at` is when the indexer wrote the row, 4 to 26 seconds late in a sample of 150 and far later after an outage, and the height tells nothing, since Base changed its block interval. The owner is the Special's first receiver, and the locked objekt's owner is read from its transfers at that time, not from `objekt.owner`, which may have changed when a late first run reads it.

Two rare cases stay wrong or undecided unless Cosmo answers. A Special from a spin, followed within 60 seconds by a grid of the same member and edition, takes that grid's lock, since both are matched in time order. A lock written more than 24 hours after its Special, after an outage that long, is not found.

### 5. Cosmo's variant

`cosmo_objekt.variant` is null for a record read before this change, `none` when Cosmo sent null, and otherwise Cosmo's word in capitals, or `OTHER` when it does not match `^[A-Z_]{1,32}$`. Without `none`, an old record would read as "original". A field Cosmo leaves out reads as null, so it never drops the objekt.

`cosmo_objekt.variant_due`, with a partial index, is set when a read changes the variant. Each run first takes the due ones and upserts them with source `cosmo`; the rule never replaces such a row. Where that changes a mark, the cursor goes back to the objekt's mint, so that objekts spun or gridded from it follow. The log counts a disagreement in the run that takes the answer in, not again when the pass goes by later. A connected account's sync revisits every objekt over time, so older records fill in by themselves.

**Consent.** Today's text says we keep "for each objekt its serial and whether Cosmo lets it be sent" and "nothing else", so it does not cover the variant. The text names it from now on, and `cosmo_session.variant_consented` (false by default) is set at a sign-in made under the new text, as `objekts_consented` was. Accounts already connected keep working and contribute no variant until their owner reconnects. Recording it for everyone at once was dropped: it breaks what they were told.

| Key | Change in en |
|---|---|
| `cosmo_session_read` | "... for each objekt its serial, whether Cosmo lets it be sent and whether Cosmo marks it as a reprint." |
| `cosmo_session_shown` | "... the media, the corrected serials and transferability, and the reprint marks of objekts you hold." |
| `cosmo_session_reprint_reconnect` (new) | "Reconnect to also share which of your objekts Cosmo marks as reprints." |

ko and ja change in the same places. The reconnect line comes with a Reconnect button, since a live account had none. When the account is about to expire, Renew takes its place and does the same.

### 6. Reading it

Every shape that names a single copy gains `reprint?: true`. Reads that already select from `objekt` add a scalar lookup of `objekt_variant` by its primary key; reads that collect token ids first use one helper, `reprintsAmong(tokenIds)`. Absent means "not known to be a reprint", so a failed or late job shows nothing wrong.

The lookup is a scalar subquery, not `EXISTS`: Postgres turns an `EXISTS` in the select list into a hash of every reprint, about 37,000 rows, which costs 13 to 33 ms on a page of 60 rows. A left join would do as well, but every query that shares the columns would need it. Measured on production, read-only, on 2026-12-28, database time before and after:

| Read | Before | After |
|---|---|---|
| Owned copies, 40,000-row page (account of 109,000) | 73 ms | 204 ms |
| Owned copies, account of 8,400 | 31 ms | 67 ms |
| Owned objekts, 8,000 rows | 94 ms | 167 ms |
| Offer picker, one page | 0.8 ms | 1.6 ms |
| Activity page | 20 ms | 26 ms |

Marked: profiles, bound lists (hidden serials too), the add pickers and the import, Market listings, the drawer's Owned and Serials, Trade posts and sets, the offer picker, offers, trades and their substitutes, chat cards, Activity and its live feed, spin rewards, and the staff trade and report views. A stack, a set's tile or a post tile that stands for several copies is marked only when all of them are reprints, and so is the drawer it opens when that drawer lists no copies. Where a set's objekts are shown one by one, each carries its own mark.

In the offer picker this holds for lists that hide serials too (owner, 2026-12-29): a set's objekts are marked, and "Any serial" is marked when every copy it can take is a reprint. Beside a set on the same list, reserved copies count too, so that the mark never tells that the set's own copy is in a trade. Where a seller's profile shows only one reprint of a collection, the mark tells which copy a hidden-serial list holds, which `packages/api/docs/offers.md` otherwise forbids. The owner chose that over a buyer who is not told. A sent offer that asks for any copy names none, so it has no mark.

Not marked, since they name a collection and no copy: home, want and unbound lists, list previews, holders, rule tiles and the Market grid. The serial number list, the CSV export, the Discord format and notification texts also stay as they are.

### 7. The look

It follows Cosmo's own reprint page. A first version had a still rim and 14 larger stars that rested after 5 seconds; the owner found it unlike Cosmo's and asked to follow theirs (2026-12-28). The CSS and the shapes are ours; none of Cosmo's files are used.

`ReprintChip` is the word RS in the card's overlay style: a small Page-coloured chip with a hairline, at the top start corner. Cosmo's tag, white on an indigo glow, was tried and dropped as harder to read (owner, 2026-12-28). It sits below the pin and lock tab when a card has one. `ObjektCard` draws it from `objekt.reprint`, so grids need no change. Rows and tables that print a serial place the same chip after it.

On the drawer's card only, `ReprintFrame` wraps each side of the card with the rim, a 1.5 px masked conic gradient, and a blurred copy behind it. A CSS animation turns their colours back and forth. A faint pastel sheen lies on the photo. Cosmo's card also tilts and drifts; the owner left that out (2026-12-28), so the glow needs no JavaScript.

30 four-point stars on the photo and 8 just outside it twinkle in CSS alone, each with its own time, and 70 specks of dust sit in one SVG. Their places come from a fixed seed, so every card has the same pattern each time, and they keep clear of the chip and of the band that holds the serial. The layer is `aria-hidden`, takes no pointer events and turns with the card when it flips (owner, 2026-12-29): each side has its own rim, glow and stars, so the stars are never mirrored. On the back a few still touch the name strip, which sits further in than on the front.

The motion goes on for as long as the drawer is open, as on Cosmo's page. WCAG 2.2.2 asks for a pause control on motion that starts by itself and runs over 5 seconds; there is none here beyond the system's reduced motion setting.

`apps/web/DESIGN.md` names the look as the one exception to the Flat Binder Rule, "no glowing borders" and "no sparkles", for the RS card in the drawer only.

RS stays RS in Korean and Japanese, as Cosmo writes it. The accessible name is "Reprint", "Reprint 오브젝트" and "Reprint版".

### 8. Two releases

First the migrations and the worker, during the sale if possible, with the new consent text, so that reconnected accounts' answers start to collect. Then the report, which walks the rule itself without Cosmo's answers: what the job wrote already follows Cosmo, so comparing that would always agree. Then the web, once the owner accepts what it says. The target is no disagreement over at least 30 objekts, with at least 5 spun and 5 gridded. With fewer to compare, the owner decides.

## Risks / Trade-offs

- [The rule marks an original as a reprint, and its price suffers] → the report comes first, Cosmo's answer wins, and an undecided copy shows nothing.
- [Few connected accounts reconnect or buy reprints, so there is little to compare] → the owner checks some in the Cosmo app by name and serial.
- [Cosmo delivers some sale objekts more than an hour late] → the report lists online season 01 First and Double minted outside their sale with no spin before them.
- [Cosmo sells reprints again, or for another artist] → the rule reads a list of sales, each with its artist, class, seasons and times; a new sale is more entries.
- [An account moved by the address map] → its transfers were rewritten together, and the pass reads one address throughout.

## Migration Plan

1. The owner runs both migrations. Neither touches an existing row or locks a table for long.
2. Deploy the web with the new consent text, and the worker, which catches up from the opening in batches. The owner reconnects `izrin96`, which holds the reprint JiWoo 107Z.
3. Run the report on production, read-only.
4. Deploy the web with the mark.

Roll back the web alone to hide the mark. The table and the column can stay.

## Open Questions

- Do reprints get their own Market floor? It waits until sellers have priced some.
