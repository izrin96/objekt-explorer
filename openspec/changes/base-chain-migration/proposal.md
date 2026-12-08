# Proposal

## Why

Cosmo froze Abstract on 2026-12-07 01:00 UTC and re-minted every unspun objekt on Base with the same token id, to a new wallet per account. The indexer still reads Abstract, so the site is frozen and every stored wallet address is one that no longer exists for its owner. User-to-user transfers reopen on Base around 2026-12-15.

## What Changes

- **BREAKING** The indexer reads Base (chain 8453): new objekt, COMO and gravity contracts, start block 62,393,001.
- A Base mint of a token id the site already holds is a migration re-mint, not a mint: it records no mint, keeps the objekt's mint time and received time, and only moves the owner when the re-mint went to a different person.
- Transferability changes and gravity reveals are read from ERC-4337 user operations paid by Cosmo's paymaster. Today's filters match nothing on Base.
- COMO balances are rebuilt from Base's first block; the COMO ledger address is not a holder.
- An address map (Abstract wallet → Base wallet) is built from the re-mint and checked against nickname pairs. A first build on 2026-12-08 mapped 632,964 wallets, 1:1, agreeing with all 18,350 nickname pairs.
- **BREAKING** Every stored Abstract address with a map entry is rewritten to its Base address: indexer history (`transfer`, `objekt`, `vote`) and the app database (`user_address`, lists, pins, locks, Cosmo sessions, open trade legs, link history). The 18,000 profile rows the nickname refresh has already split since the freeze are merged back.
- Abstract-era block numbers are shifted below Base's so stored heights keep one order.
- A nickname refresh that finds the same Cosmo account at a new address moves the profile instead of splitting it.
- Staff transaction links open the explorer of the chain the transaction is on.
- Two flaws of the 2025 Polygon → Abstract merge are repaired first: 2,336 blanked addresses get their Polygon address back, and 99 objekts Cosmo re-minted to another person get the missing transfer.

## Non-goals

- No resync from scratch, and no second copy of Polygon data: production `transfer` already holds it.
- No change to how profiles, activity or trades are read. The rewrite exists so they need none.
- Wallets with no map entry (99,443 on 2026-12-08, holding 504,790 objekts Cosmo has not re-minted) keep their Abstract address and holdings. Hiding or labelling them is a later decision.
- No automatic job for late map entries; a script the owner runs applies them.

## Routes

`/@{$nickname}` and its tabs (profile, trades, lists), `/` activity and live feed, collection and objekt pages that show owners and history, and the staff trade tracking page under `/m`. No route is added or renamed.

## Capabilities

### New Capabilities

- `chain-address-migration`: how the site maps wallets across a Cosmo chain move, rewrites stored addresses, and keeps a profile on its account when Cosmo reports a new address.

### Modified Capabilities

- `indexer-objekts`: adds how a re-mint of a known token is recorded, how transferability changes sent through user operations are read, and how chain positions from two chains are ordered.

## Impact

- `apps/indexer`: processor filters, parser, main handler, env defaults.
- `packages/lib`: `Addresses`, `cacheUsers`. `packages/api`: profile nickname refresh.
- `packages/db`: the map table in `indexer-migrations/` and its mirror; no app schema change.
- `apps/worker`: two scripts (build map, apply map). `apps/web`: explorer link.
- Operations: backups of both databases, worker and indexer stopped during the rewrite, new RPC and start block, the Subsquid status row reset, about 40 GB of free disk.
