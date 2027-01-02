# Objekts: what we know

How Cosmo's objekts work, as far as this project has found out. Cosmo documents little of it, so each fact says where it comes from:

- **Cosmo**: Cosmo or Modhaus says so.
- **Measured**: read from the chain, our database or Cosmo's API, with the date.
- **Code**: this repo relies on it; the file is named.
- **Guess**: fits what we saw, not proven.

A new finding goes here with its label. How our jobs use a fact stays in that package's docs.

## The basics

- An **objekt** is one token: one owner, one serial. A **collection** is what it is a copy of, such as Atom01 JiWoo 107Z: season, member, number. (Code)
- Our slug comes from the name in Cosmo's metadata without its `#…` (`handleCollection`, `apps/indexer/src/main.ts`). Two things with one name are one collection to us. (Code)
- A number ending in `Z` is **online** (digital). Any other, mostly `A`, is **offline**: a physical card, scanned by QR code. (Code: `collectionFields`, `apps/indexer/src/collection-fields.ts`)
- Artists: tripleS, ARTMS and idntt. tripleS and ARTMS use seasons Atom, Binary, Cream, Divine and Ever, then start again as 02. idntt uses Spring25, Summer25, Cool27 and so on, where the number is a year, not a round, and Winter (or Cool, in 2027) opens the year (Measured, 2027-01-02). So the short form that repeats the season's letter (`CC366` for Cream02 366) is never built for idntt: a list rule names the season (`Cool27 100`), a card shortens it (`Su25 201Z`), and the Discord format puts an emoji before the year, or before the name when it groups by season. A season without a short name or an emoji is written in full. (Code: `collectionCode`, `packages/api/src/schemas/list-rule.ts`; `getCollectionShortNo`, `apps/web/src/features/objekt/objekt-utils.ts`; `SEASON_EMOJIS`, `apps/web/src/features/discord/format.ts`)

## Classes

Numbers seen in our database (Measured, 2026-12-28). People say FCO, SCO and DCO for First, Special and Double Class Objekt.

| Class   | tripleS and ARTMS, online | idntt, online |
| ------- | ------------------------- | ------------- |
| Welcome | 100Z                      | 100Z, 200Z    |
| First   | 101Z to 120Z              | none          |
| Basic   | none                      | 101Z to 108Z  |
| Special | 201Z to 219Z              | 301Z, 302Z    |
| Event   | none                      | 201Z to 252Z  |
| Double  | mostly 3xxZ               | none          |
| Premier | 401Z, 402Z                | none          |
| Unit    | 601Z, 602Z (tripleS)      | 401Z          |
| Motion  | 501Z to 504Z              | 501Z          |

tripleS also has a Zero class (000Z).

**Editions**, tripleS and ARTMS only (Code: `packages/lib/src/collection-edition.ts`):

| Edition | First      | Special  | Special, tripleS Atom01 |
| ------- | ---------- | -------- | ----------------------- |
| 1st     | 101 to 108 | 201, 202 | 201, 202                |
| 2nd     | 109 to 116 | 203, 204 | 216, 217                |
| 3rd     | 117 to 120 | 205, 206 | 218, 219                |

## How an objekt comes to be

Every way is a mint, a transfer from the zero address. The mint never says which way it was; what happened around it does.

**COMO tells a spin from the rest.** A spin's result comes with no COMO for its owner, or an amount of 0. Everything else comes with some, in the same user operation. (Measured on Base receipts, 2026-12-30)

- All artists and classes, 40 minutes on each of 5 days since 2026-12-10: 161 spun, none paid; 621 not spun, all paid.
- The Reprint sale's first 80 hours, 79,087 mints: of 6,669 our pairing called spun, 6 were paid, all purchases near a spin. All 3,403 bought by someone who spun in the hour before were paid.
- It does not tell a purchase from a grid, nor which of several spins a result belongs to.
- One transaction can carry several people's operations. Each ends with a `UserOperationEvent`, so count only the COMO between two of them. (Code: `apps/worker/src/lib/como-paid.ts`)

### Spin

The owner sends an objekt to the spin address and gets another one, or nothing.

- We pair a spin with the owner's next mint of the same artist and season within 10 minutes. (Code: `packages/lib/src/spin-pairing.ts`; rules in `openspec/specs/web-spin-results/`)
- The reward has the season of the objekt spun: all 3,835 spins that stood alone on 2026-12-25 and 26 and in the first four hours of the Reprint sale, in tripleS, ARTMS and idntt. (Measured)
- No Double came from a spin: in the same 80 hours our pairing took 4 for a spin's result, and all 4 were paid. (Measured, 2026-12-30)
- A result can come later than 10 minutes: one came 32 minutes after its spin. (Measured, 2026-12-30)
- Spins give mostly First, or Basic for idntt, and a few Welcome, Special and Premier. (Measured: one day to 2026-12-27)
- An old season keeps growing through spins after its sale ended: 200 to 600 season 01 tripleS mints a day in the week before 2026-12-27. (Measured)
- Several mints to one address in one transaction are a purchase, unless each has a spin of its own waiting. (Code: the same file)
- Cosmo sometimes mints many people's rewards in one transaction, and twice in the eight days to 2026-12-26 someone got two in it. (Measured)
- **Trap:** a single objekt of the same artist and season, bought within 10 minutes of a spin that broke, can be taken for its result. (Code)

### Special Grid

The owner uses one full edition of a member's First objekts and gets a Special of that edition. The First objekts stay with the owner and can no longer be sent.

- 1st and 2nd edition take 8 objekts, 3rd takes 4, all different numbers of one season and member. (Measured: 234 tripleS grids, 2026-12-26 and 27)
- One of those grids held an offline First beside online ones, so a grid can mix them. (Measured, one case)
- A grid gives one of the two Specials of its edition, about evenly, for all three artists: idntt 301Z 3,841 and 302Z 3,836; tripleS 201Z 2,118 and 202Z 2,069; ARTMS 201Z 629 and 202Z 629; tripleS Atom01 2nd edition 216Z 132 and 217Z 132. (Measured: grids locked since 2026-12-07, 2027-01-01)
- idntt's grid takes one member's Basic 101Z to 108Z of one season and gives 301Z or 302Z. (Measured, 2027-01-01)
- The chain shows the grid as a transferability change to `false` on those objekts, usually within a minute of the Special's mint and in another transaction. The longest seen is 72 seconds before it and 18 after. We store it in `transferability_update`. (Measured)
- One transaction can lock several grids, of one person or more: 8, 12 and 16 copies of a 4-objekt edition were seen. The call names each grid's copies one after another, in token id order. It does not say which Special each grid gave. (Measured, 2026-12-30)
- To find the grid behind a Special, match owner, season, member **and edition**. By time alone, the nearest lock was another edition's for 18 of 248.
- 14 online Divine02 Specials (201Z, 202Z) had no spin and no lock near them. We don't know where they came from.

### Purchase

Several objekts bought together arrive in one transaction. A single one looks like any other mint, but for its COMO. (Measured)

### Scan of a physical card

An offline objekt is minted when its card is scanned. Its token id was reserved when the cards were made, so it is far lower than those of the same day: 295,242 to 13,177,125 on days when new online ids were near 32,700,000. (Measured: 127 season 01 scans, 2026-12-25 to 27)

## Serials

- Cosmo's public metadata has carried no serial since 2026-06-04 08:07:02 UTC. Newer serials are our own numbering. (Code: `V1_CUTOFF_MS`, `packages/lib/src/serial.ts`)
- **Online:** they follow mint order, corrected by the serials connected accounts' Cosmo reads confirm. See `openspec/specs/worker-online-serials/`.
- **Offline:** they follow the reserved token ids. See `apps/worker/docs/offline-serials.md`.
- Two objekts can share a serial: Cosmo itself has minted doubles.

## Sending

Whether an objekt can be sent is the chain's `isObjektTransferable`. Welcome objekts and gridded ones are the usual ones that can't, and Cosmo's app and the chain do not always agree. The rules are in `apps/worker/docs/cosmo-objekts.md` (Cosmo objekt data) and `apps/indexer/AGENTS.md` (Transferability at mint).

## Reprint Series (RS)

Season 01 tripleS and ARTMS objekts sold again for Modhaus's 5th anniversary, on the Cosmo web shop only, from 2026-12-28 to 2027-01-01 KST. idntt has no such page. (Cosmo: <https://reprint.mod-haus.com/triples>, read 2026-12-27, and <https://reprint.mod-haus.com/artms>, read 2026-12-29)

- **What is sold:** every online First of Atom01 to Ever01 (tripleS 1,880 collections, ARTMS 500), one season a day, the same day for both artists, and Doubles on all five days (tripleS 1,127 collections, ARTMS 425). (Cosmo)
- **Spin:** an RS objekt gives an RS objekt. (Cosmo)
- **Grid:** one RS First among the 8 or 4 is enough to make the Special RS. (Cosmo)
- **Same collection:** an RS copy has the original's name, number and image. No new collection appears. (Measured, 2026-12-27)
- **Serials** run on from the original's last one: Atom01 JiWoo 116Z ended at 903 and went on at 904. (Checked by the owner, 2026-12-28; the same as Cosmo for 107Z #1270)
- **A late delivery happens:** 14 Atom01 Firsts one buyer paid for came 11 hours after Atom01's day ended. (Measured, 2026-12-30)
- **Mint date does not tell them apart**, since originals still come out of spins and grids.

Where the mark is:

| Source                                            | Has it?                                                      |
| ------------------------------------------------- | ------------------------------------------------------------ |
| Cosmo's signed-in objekt list, `metadata.variant` | Yes: `"REPRINT"`, and `null` on an original                  |
| Cosmo's public metadata                           | No                                                           |
| Mint event and `tokenURI`                         | No                                                           |
| Mint call                                         | None found. One of its functions was not read field by field |

Without a connected account it can be worked out from how the objekt was minted. The rule, its numbers and its weak cases are in `openspec/changes/archive/2026-12-29-reprint-mark/` and the change `rs-detection`.

## Where facts can be read

| Source                                           | Gives                                                                        | Limits                               |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------ |
| Base chain                                       | owner, transfers, transferability                                            | never a serial, a class or a reason  |
| `/bff/v3/objekts/nft-metadata/{tokenId}`, public | name, artist, class, member, season, number, image, background colour        | no serial, no back image, no variant |
| `/bff/v3/objekt-summaries`, signed in            | serial, variant, grid use, why it can't be sent, back image, colours, motion | the account's own objekts only       |

The signed-in list is private data: read it only as the account's consent text allows (`/account/collection-data`), and never the owner, address or user beside an objekt.

The contracts and the spin address are in `packages/lib/src/index.ts` (`Addresses`). The chain has been Base since 2026-12-07; the history before it is in `apps/indexer/AGENTS.md`.

## Open questions

- Where do online Specials with no spin and no grid come from?
- Do RS Specials read `REPRINT` in Cosmo, as its page says? We have read one RS objekt, a bought one.
- Does Cosmo use other `variant` values?
- What do the numbers in the mint call mean? In one function they look like a COMO id and amount. (Guess)
