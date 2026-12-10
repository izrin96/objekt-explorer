# Indexer

Indexes Cosmo Objekt NFTs.

Forked from [teamreflex/cosmo-web/apps/indexer](https://github.com/teamreflex/cosmo-web/tree/main/apps/indexer) with changes.

## Changes

### Runtime

- Runs on Bun: `tsc` compiles to CommonJS in `lib/` and `bun lib/main.js` runs it. Running `src/` directly fails, since Bun loads it as ESM and the generated models' circular decorator metadata throws
- Patches `@subsquid/http-client` to drop `compress: true`, which makes Bun's fetch gzip request bodies the SQD gateway cannot read
- The SQD gateway is optional: with `SQD_ENDPOINT` unset the processor ingests every block over RPC

### Chain

- Reads Base from Cosmo's first Base block; the Polygon and Abstract history came over in the database, not from a resync
- Reads transferability changes and gravity reveals from Cosmo's ERC-4337 user operations as well as direct transactions
- Treats a Base mint of a token it already holds as a re-mint: no mint row, no metadata fetch, and a transfer only when the objekt changed hands

### Database

- Uses PostgreSQL 18 with UUID v7 primary keys
- Patches `@subsquid/typeorm-store/lib/hot.js` to remove `text[]` cast for UUID support
- Updates migration script to use cascade delete/update
- `src/model/generated/` is hand-maintained (column types and lengths, plus columns added through drizzle migrations), so the squid codegen is removed: regenerating would drop them. `schema.graphql` is kept as a reference only

### Real-time

- Publishes transfers to Redis; the worker relays them to Centrifugo

### Metadata

- Holds a transfer in `pending_transfer` when the metadata fetch fails
- The worker's `fix-collection` job replays held transfers
