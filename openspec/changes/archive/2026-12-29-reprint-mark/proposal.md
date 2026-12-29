# Proposal

## Why

From 2026-12-28 to 2027-01-01 KST Cosmo sells season 01 tripleS and ARTMS objekts again as the Reprint Series. The reprints join the original collections: same name, number, image and running serials. Only Cosmo's signed-in data tells them apart (`variant: "REPRINT"`), so on our site a buyer can't see which one they are paying for, and a seller can't price the two apart.

How each objekt was minted is public, and it gives reprints away. Before the sale, online season 01 tripleS First and Double came only from spins, apart from 2 of 823 in 48 hours. In its first 55 minutes, 8,687 of 8,923 came with no spin before them.

## What Changes

- The worker works out reprints for everyone from stored transfers: bought in the sale, spun from a reprint, or made in a grid that held one.
- The Cosmo sync, which already reads connected accounts' objekts, also records Cosmo's own `variant`, only for accounts connected or reconnected after the consent text names it. Cosmo's answer always wins over ours.
- A read-only report compares the two. Nothing shows on the site until the owner accepts it.
- An **RS** chip marks a reprint wherever a single copy shows: profile, bound lists, Market listings, Trade, offers, chat, Activity and the drawer.
- The large card in the drawer gets Cosmo's reprint look, for reprints only: a thin rainbow rim with a soft glow, a faint sheen and small twinkling stars.

Routes: `/@$nickname` and its lists, `/list/$slug`, `/market`, `/trade` and its pages, `/activity`, and the drawer on every page that opens it.

## Non-goals

- A filter for reprints, and separate Market floors, price history or rarity for them. Both versions stay one collection.
- An Original / Reprint choice on an unbound list or a want list, whose entries name no copy. A note says it there (`another-price-on-a-list`).
- Serials. Reprints run on from the original's last serial, and ours already match.
- The CSV export and the Discord format.
- Tilt, and any glow or stars outside the drawer.
- Spin pairing itself, which `spin-reward-same-season` corrects and this change reuses. It can still take a single objekt of the same season, bought within 10 minutes of a spin that broke, for its reward.

## Capabilities

### New Capabilities

- `worker-reprints`: how the site decides that an objekt is a reprint, and which source wins.
- `web-reprints`: where the mark shows and how it looks.

### Modified Capabilities

- `worker-cosmo-objekt-data`: the variant joins what is recorded per objekt, under its own consent.
- `web-cosmo-session`: the consent text names it.

## Impact

- **Database:** a new indexer table `objekt_variant`, and new columns `cosmo_objekt.variant` and `cosmo_session.variant_consented`: two migrations, each run by the owner.
- **Worker:** a new job and its pure rule, the Cosmo sync's record step, a read-only report.
- **Cosmo package:** `summaryObjektSchema` reads `variant`.
- **API:** objekts read as single copies gain an optional `reprint`, on `/rpc` and `/api/v1`.
- **Web:** `ObjektCard`, the drawer and the rows that print a serial; `apps/web/DESIGN.md` gains the exceptions the owner allowed for RS cards: the glow (2026-12-27) and the sparkles (2026-12-28).
- No indexer change and no new request to Cosmo.
