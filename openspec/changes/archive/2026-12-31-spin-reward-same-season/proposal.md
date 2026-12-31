# Proposal

## Why

Activity can show an objekt as a spin's reward when the spin did not give it. A spin takes the owner's next mint of the same artist within 10 minutes, so an objekt bought just after a spin that broke is shown as its result, even from another season. The Reprint Series sale (2026-12-28 to 2027-01-01 KST) makes people spin and buy old seasons minutes apart.

Measured on production, read-only:

- **A reward has the season of the objekt spun.** All 3,835 spins on 2026-12-25 and 26 (UTC) and in the sale's first four hours that had no other spin and only one mint within 10 minutes got one of the same season, in tripleS, ARTMS and idntt.
- **Wrong today:** of 50,078 pairs from 2026-12-23 to 26, 13 cross seasons and 12 take an objekt from a bundle bought in one transaction. In the sale's first four hours it is 4 and 3 of 2,206.

## What Changes

- A reward must be of the same season as the objekt spun, as well as the same artist.
- Objekts that reach one address in one transaction are rewards only when each of them can be paired with a spin of its own. Otherwise they were bought, and none is a reward.
- A spin that loses a wrong reward shows the right one, or Broke. The objekt it wrongly held is listed as a mint again.
- Past spins are corrected too, since pairs are worked out when a page is read and stored nowhere.

## Non-goals

- A single objekt of the same artist and season, bought within 10 minutes of a spin that broke. Nothing on the chain tells it from a reward.
- The 10-minute window and the newest-spin-first order.
- Any change to how a spin row looks, or to the Group spins toggle.
- The Reprint mark itself (`reprint-mark`), which reuses this pairing.

Routes covered: `/activity` and the profile's Activity history tab, `/@{nickname}/trades`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-spin-results`: Spin reward pairing also asks for the same season, and a new requirement says when objekts that arrive together are rewards.

## Impact

- `packages/lib/src/spin-pairing.ts`, used by the server read (`packages/api/src/services/activity/spin-rewards.ts`) and the live feed (`apps/web/src/features/activity/live-spins.ts`).
- The server read also selects each transfer's season and transaction hash. No migration, no new index, no API change, no new text.
- `docs/objekts.md`, which says several mints in one transaction are never a spin. That is not quite true (see design).
- The `reprint-mark` plan, which states its own version of both rules.
