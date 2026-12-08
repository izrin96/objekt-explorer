import type { CosmoObjektMetadataV1 } from "@repo/cosmo/types/metadata";
import { addr, chunk, slugifyObjekt, Addresses } from "@repo/lib";
import { TypeormDatabase, type Store } from "@subsquid/typeorm-store";
import { In, IsNull } from "typeorm";

import { collectionChanged, collectionFields } from "./collection-fields";
import type { RevealFunction, TransferabilityUpdateEvent } from "./contract-calls";
import { env } from "./env";
import { createHold } from "./hold";
import { fetchMetadata } from "./metadata";
import {
  type TokenRead,
  isMint,
  mintReads,
  readTransferability,
  transferableAfterRead,
} from "./mint-transferability";
import {
  AddressMap,
  Collection,
  ComoBalance,
  ListEventOutbox,
  Objekt,
  PendingTransfer,
  type Transfer,
  TransferabilityUpdate,
  Vote,
} from "./model";
import { type ComoBalanceEvent, type VoteEvent, parseBlocks } from "./parser";
import { processor, type ProcessorContext } from "./processor";
import { publish } from "./redis";
import { decideRemint } from "./remint";

const db = new TypeormDatabase({ supportHotBlocks: true });

const LIVE_WINDOW_MS = 5 * 60 * 1000;

function isLive(blocks: { header: { timestamp: number } }[]) {
  const last = blocks.at(-1);
  return last !== undefined && Date.now() - last.header.timestamp < LIVE_WINDOW_MS;
}

processor.run(db, async (ctx) => {
  const { transfers, transferability, comoBalanceUpdates, votes, reveals } = parseBlocks(
    ctx.blocks,
  );

  if (env.ENABLE_OBJEKTS) {
    if (transfers.length > 0) {
      ctx.log.info(`Processing ${transfers.length} objekt transfers`);
    }

    const transferBatchAll: Transfer[] = [];
    // tokenId → the block whose chain read set a new objekt's transferable
    const readBlocks = new Map<string, number>();

    // chunk everything into batches
    await chunk(transfers, env.COSMO_PARALLEL_COUNT, async (chunk) => {
      const transferBatch: Transfer[] = [];
      const pendingBatch: PendingTransfer[] = [];
      const collectionBatch = new Map<string, Collection>();
      const objektBatch = new Map<string, Objekt>();
      const transferBlocks = new Map<string, number>();

      const held = await ctx.store.find(PendingTransfer, {
        where: { tokenId: In([...new Set(chunk.map((e) => e.transfer.tokenId))]) },
      });
      const decide = createHold(held.map((p) => p.tokenId));
      const heldIds = new Set(held.map((p) => p.tokenId));

      // a mint of a token already recorded is Cosmo re-minting it on a new chain (`remint.ts`)
      const mintIds = [
        ...new Set(chunk.filter((e) => isMint(e.transfer)).map((e) => e.transfer.tokenId)),
      ];
      const knownMinted = new Map(
        (mintIds.length > 0
          ? await ctx.store.find(Objekt, {
              where: { id: In(mintIds) },
              relations: { collection: true },
            })
          : []
        ).map((o) => [o.id, o]),
      );
      const remints = new Set<number>();
      for (const [j, { transfer }] of chunk.entries()) {
        const known = knownMinted.get(transfer.tokenId);
        if (isMint(transfer) && known?.collection && !heldIds.has(transfer.tokenId)) {
          remints.add(j);
        }
      }
      const addressMap = newAddressMapView();
      await loadAddressMap(
        ctx,
        addressMap,
        [...remints].map((j) => knownMinted.get(chunk[j]!.transfer.tokenId)!.owner),
      );
      const addressMapBatch: AddressMap[] = [];

      // re-mints keep what they have, so they fetch no metadata and read no chain transferability
      const metadataBatch = await Promise.all(
        chunk.map(async (e, j) => (remints.has(j) ? null : fetchMetadata(e.transfer.tokenId))),
      );
      const transferableAtMint = await readTransferability(
        ctx._chain.client,
        mintReads(chunk.filter((_, j) => !remints.has(j))),
      );
      const newlyMintedIds: string[] = [];
      // objekts first seen on a transfer that is not their mint (a run from a late START_BLOCK)
      const firstSeen: { objekt: Objekt; read: TokenRead }[] = [];
      const heldMintUpdates: TransferabilityUpdate[] = [];

      for (const [
        j,
        { transfer, blockNumber, blockHash, transactionIndex, logIndex },
      ] of chunk.entries()) {
        if (remints.has(j)) {
          const existing = objektBatch.get(transfer.tokenId) ?? knownMinted.get(transfer.tokenId)!;
          const owner = existing.owner;
          // only a hold set earlier in this chunk can park it; it has no chain read to carry
          if (decide(transfer.tokenId, { known: true, resolved: true }) === "park") {
            pendingBatch.push(pendingTransfer(transfer, blockNumber, logIndex));
            continue;
          }
          await loadAddressMap(ctx, addressMap, [owner]);
          const decision = decideRemint({
            owner,
            to: transfer.to,
            spin: Addresses.SPIN,
            baseOf: addressMap.baseOf.get(owner),
            isBase: addressMap.bases.has(owner),
          });
          if (decision.kind === "skip") continue;
          if (decision.kind === "map" || decision.kind === "move") {
            if (decision.kind === "map") {
              addressMapBatch.push(
                new AddressMap({
                  id: owner,
                  baseAddress: transfer.to,
                  source: "remint",
                  createdAt: new Date(),
                  appliedAt: null,
                }),
              );
              addressMap.baseOf.set(owner, transfer.to);
              addressMap.bases.add(transfer.to);
            }
            // the same person's new wallet: no transfer, and received_at stays
            existing.owner = transfer.to;
            objektBatch.set(existing.id, existing);
            continue;
          }
          transfer.from = decision.from;
          const objekt = moveObjekt(existing, transfer);
          objektBatch.set(objekt.id, objekt);
          transfer.objekt = objekt;
          transfer.collection = existing.collection;
          transferBatch.push(transfer);
          transferBlocks.set(transfer.id, blockNumber);
          continue;
        }

        const metadata = metadataBatch[j] ?? null;
        // a mint's objekt, if any, is in the buffer or `knownMinted`, which was read in this chunk
        const existing = isMint(transfer)
          ? (objektBatch.get(transfer.tokenId) ?? knownMinted.get(transfer.tokenId))
          : await findObjekt(ctx, objektBatch, transfer.tokenId);
        // an objekt with no collection has none to keep, so a failed fetch holds its transfer
        const action = decide(transfer.tokenId, {
          known: existing?.collection !== undefined && existing.collection !== null,
          resolved: metadata !== null,
        });

        let objekt: Objekt;
        let collection: Collection;
        if (action === "record" && metadata) {
          if (existing) {
            objekt = moveObjekt(existing, transfer);
          } else if (isMint(transfer)) {
            objekt = newObjekt(
              metadata,
              transfer,
              chainValue(transferableAtMint, transfer.tokenId),
            );
          } else {
            objekt = newObjekt(metadata, transfer, false);
            firstSeen.push({ objekt, read: { tokenId: transfer.tokenId, blockNumber, blockHash } });
          }
          const handled = await handleCollection(ctx, metadata, collectionBatch, transfer);
          collection = handled.collection;
          if (handled.save) collectionBatch.set(collection.slug, collection);
          objekt.collection = collection;
          if (!existing) {
            newlyMintedIds.push(objekt.id);
            readBlocks.set(objekt.id, blockNumber);
          }
        } else if (action === "keep-collection" && existing?.collection) {
          objekt = moveObjekt(existing, transfer);
          collection = existing.collection;
        } else {
          pendingBatch.push(pendingTransfer(transfer, blockNumber, logIndex));
          if (isMint(transfer)) {
            heldMintUpdates.push(
              new TransferabilityUpdate({
                id: Bun.randomUUIDv7(),
                tokenId: transfer.tokenId,
                transferable: chainValue(transferableAtMint, transfer.tokenId),
                blockNumber,
                transactionIndex,
                hash: transfer.hash,
                appliedAt: null,
              }),
            );
          }
          continue;
        }
        objektBatch.set(objekt.id, objekt);

        // handle transfer
        transfer.objekt = objekt;
        transfer.collection = collection;
        transferBatch.push(transfer);
        transferBlocks.set(transfer.id, blockNumber);
      }

      if (firstSeen.length > 0) {
        const atTransfer = await readTransferability(
          ctx._chain.client,
          firstSeen.map((f) => f.read),
        );
        for (const { objekt } of firstSeen) {
          objekt.transferable = chainValue(atTransfer, objekt.id);
        }
      }

      if (pendingBatch.length > 0) {
        ctx.log.warn(`Holding ${pendingBatch.length} transfers until their metadata is fetched`);
        await ctx.store.insert(pendingBatch);
      }

      if (addressMapBatch.length > 0) {
        ctx.log.info(`Adding ${addressMapBatch.length} address map entries from re-mints`);
        await ctx.store.insert(addressMapBatch);
      }

      // the replay applies these over the metadata's guess, like any other pending update
      if (heldMintUpdates.length > 0) {
        await ctx.store.insert(heldMintUpdates);
      }

      // apply any pending transferability updates that were waiting for these mints
      if (newlyMintedIds.length > 0) {
        await applyPendingTransferabilityUpdates(ctx, objektBatch, newlyMintedIds, readBlocks);
      }

      // upsert collections
      if (collectionBatch.size > 0) {
        await ctx.store.upsert(Array.from(collectionBatch.values()));
      }

      // upsert objekts
      if (objektBatch.size > 0) {
        await ctx.store.upsert(Array.from(objektBatch.values()));
      }

      // upsert transfers
      if (transferBatch.length > 0) {
        await ctx.store.upsert(transferBatch);
        transferBatchAll.push(...transferBatch);
      }

      // mints should not be inserted into the outbox
      const userTransfers = transferBatch.filter((t) => t.from !== Addresses.NULL);

      // insert outbox rows
      if (!env.SKIP_OUTBOX && userTransfers.length > 0) {
        const outboxRows = userTransfers.map(
          (t) =>
            new ListEventOutbox({
              transferId: t.id,
              fromAddress: t.from,
              toAddress: t.to,
              collectionId: t.collection.slug,
              tokenId: t.tokenId,
              timestamp: new Date(t.timestamp),
              blockNumber: transferBlocks.get(t.id)!,
            }),
        );
        await ctx.store.insert(outboxRows);
      }
    });

    // publish transfers to redis for websocket broadcast; skipped while catching up so history
    // neither floods the live feed nor builds a multi-megabyte message. Not `ctx.isHead` alone:
    // a hot update of several blocks runs one slice per block and only the last one is the head
    if (isLive(ctx.blocks) && transferBatchAll.length > 0) {
      publish("transfers", JSON.stringify(transferBatchAll)).catch((error) =>
        ctx.log.warn(`Failed to publish transfers to Redis: ${error}`),
      );
    }

    // process transferability updates separately from transfers
    if (transferability.length > 0) {
      ctx.log.info(`Handling ${transferability.length} transferability updates`);
      await handleTransferabilityUpdates(ctx, transferability, readBlocks);
    }

    // #region como balance updates
    if (comoBalanceUpdates.length > 0) {
      ctx.log.info(`Processing ${comoBalanceUpdates.length} COMO balance updates`);
    }

    await chunk(comoBalanceUpdates, 2000, async (chunk) => {
      const comoBalanceBatch = new Map<string, ComoBalance>();
      for (const event of chunk) {
        const balances = await handleComoBalanceUpdate(ctx, comoBalanceBatch, event);

        for (const balance of balances) {
          comoBalanceBatch.set(
            balanceKey({ owner: balance.owner, tokenId: balance.tokenId }),
            balance,
          );
        }
      }

      if (comoBalanceBatch.size > 0) {
        await ctx.store.upsert(Array.from(comoBalanceBatch.values()));
      }
    });
    // #endregion
  }

  if (env.ENABLE_GRAVITY) {
    // #region votes
    const voteBatch: Vote[] = [];

    if (votes.length > 0) {
      ctx.log.info(`Processing ${votes.length} gravity votes`);
    }

    for (const event of votes) {
      const vote = handleVoteCreation(event);
      voteBatch.push(vote);
    }

    if (voteBatch.length > 0) {
      await ctx.store.upsert(voteBatch);
    }
    // #endregion

    // #region reveals
    if (reveals.length > 0) {
      ctx.log.info(`Processing ${reveals.length} gravity reveals`);
      await handleReveals(ctx, reveals);
    }
    // #endregion
  }
});

/**
 * The collection for this metadata, created when new; `save` is false when the row already
 * holds every value, so the batch's upsert skips it.
 */
async function handleCollection(
  ctx: ProcessorContext<Store>,
  metadata: CosmoObjektMetadataV1,
  buffer: Map<string, Collection>,
  transfer: Transfer,
) {
  const slug = slugifyObjekt(metadata.objekt.collectionId);

  // fetch from db
  let collection = await ctx.store.get(Collection, {
    where: {
      slug: slug,
    },
  });

  // fetch out of buffer
  if (!collection) {
    collection = buffer.get(slug);
  }

  const fields = collectionFields(metadata);
  if (collection) {
    if (!collectionChanged(collection, fields)) return { collection, save: false };
    Object.assign(collection, fields);
    return { collection, save: true };
  }

  collection = new Collection({
    id: Bun.randomUUIDv7(),
    contract: addr(metadata.objekt.tokenAddress),
    createdAt: new Date(transfer.timestamp),
    collectionId: metadata.objekt.collectionId,
    slug: slug,
    textColor: metadata.objekt.textColor,
    backImage: metadata.objekt.backImage,
    backgroundColor: metadata.objekt.backgroundColor,
    accentColor: metadata.objekt.accentColor,
    ...fields,
  });
  return { collection, save: true };
}

/**
 * Find an objekt in the buffer or the database.
 */
async function findObjekt(
  ctx: ProcessorContext<Store>,
  buffer: Map<string, Objekt>,
  tokenId: string,
) {
  return (
    buffer.get(tokenId) ??
    (await ctx.store.get(Objekt, {
      where: { id: tokenId },
      relations: { collection: true },
    }))
  );
}

function pendingTransfer(transfer: Transfer, blockNumber: number, logIndex: number) {
  return new PendingTransfer({
    id: transfer.id,
    tokenId: transfer.tokenId,
    from: transfer.from,
    to: transfer.to,
    timestamp: transfer.timestamp,
    hash: transfer.hash,
    blockNumber,
    logIndex,
  });
}

type AddressMapView = {
  /** abstract_address → base_address */
  baseOf: Map<string, string>;
  /** addresses that are some entry's base_address */
  bases: Set<string>;
  looked: Set<string>;
};

function newAddressMapView(): AddressMapView {
  return { baseOf: new Map(), bases: new Set(), looked: new Set() };
}

/**
 * What `address_map` says about these addresses, in two queries for those not looked up yet.
 */
async function loadAddressMap(
  ctx: ProcessorContext<Store>,
  view: AddressMapView,
  addresses: string[],
) {
  const fresh = [...new Set(addresses)].filter((a) => !view.looked.has(a));
  if (fresh.length === 0) return;
  for (const a of fresh) view.looked.add(a);

  const asKeys = await ctx.store.find(AddressMap, { where: { id: In(fresh) } });
  const asBases = await ctx.store.find(AddressMap, { where: { baseAddress: In(fresh) } });
  for (const entry of asKeys) view.baseOf.set(entry.id, entry.baseAddress);
  for (const entry of asBases) view.bases.add(entry.baseAddress);
}

/**
 * Move a known objekt to the transfer's receiver. Transferable is left alone.
 */
function moveObjekt(objekt: Objekt, transfer: Transfer) {
  objekt.receivedAt = new Date(transfer.timestamp);
  objekt.owner = addr(transfer.to);
  return objekt;
}

/**
 * Create the objekt row from its metadata. Transferable comes from the chain: the metadata's value
 * is a guess from the class.
 */
function newObjekt(metadata: CosmoObjektMetadataV1, transfer: Transfer, transferable: boolean) {
  return new Objekt({
    id: transfer.tokenId,
    mintedAt: new Date(transfer.timestamp),
    receivedAt: new Date(transfer.timestamp),
    owner: addr(transfer.to),
    serial: metadata.objekt.objektNo,
    transferable,
  });
}

function chainValue(transferable: Map<string, boolean>, tokenId: string) {
  const value = transferable.get(tokenId);
  if (value === undefined) {
    throw new Error(`No chain transferability read for token ${tokenId}`);
  }
  return value;
}

/**
 * Record every transferability update as an append-only audit row, applying it
 * immediately when the objekt already exists. Updates for objekts that don't
 * exist yet (e.g. their mint transfer hasn't been seen) are left pending
 * (appliedAt = null) and picked up later by applyPendingTransferabilityUpdates
 * once the objekt is minted, instead of being silently dropped. For an objekt created in this
 * batch, an update at or before the block of its chain read can only turn it false
 * (`transferableAfterRead`).
 */
async function handleTransferabilityUpdates(
  ctx: ProcessorContext<Store>,
  updates: TransferabilityUpdateEvent[],
  readBlocks: ReadonlyMap<string, number>,
) {
  const objektBatch = new Map<string, Objekt>();
  const updateRows: TransferabilityUpdate[] = [];
  const created = new Map<
    string,
    { read: { readBlock: number; transferable: boolean }; changes: TransferabilityUpdateEvent[] }
  >();

  for (const update of updates) {
    const objekt = await ctx.store.get(Objekt, update.tokenId);
    const appliedNow = objekt !== undefined;
    const readBlock = readBlocks.get(update.tokenId);

    if (objekt && readBlock !== undefined) {
      let entry = created.get(objekt.id);
      if (!entry) {
        entry = { read: { readBlock, transferable: objekt.transferable }, changes: [] };
        created.set(objekt.id, entry);
      }
      entry.changes.push(update);
      objekt.transferable = transferableAfterRead(entry.read, entry.changes);
      objektBatch.set(objekt.id, objekt);
    } else if (objekt) {
      objekt.transferable = update.transferable;
      objektBatch.set(objekt.id, objekt);
    } else {
      ctx.log.warn(
        `Objekt ${update.tokenId} not found yet for transferability update, marking pending`,
      );
    }

    updateRows.push(
      new TransferabilityUpdate({
        id: Bun.randomUUIDv7(),
        tokenId: update.tokenId,
        transferable: update.transferable,
        blockNumber: update.blockNumber,
        transactionIndex: update.transactionIndex,
        hash: update.hash,
        appliedAt: appliedNow ? new Date() : null,
      }),
    );
  }

  if (updateRows.length > 0) {
    await ctx.store.insert(updateRows);
  }
  if (objektBatch.size > 0) {
    await ctx.store.upsert(Array.from(objektBatch.values()));
  }
}

/**
 * Apply any transferability updates that arrived before their objekt was
 * minted, now that the objekt(s) in `newlyMintedIds` exist. Mutates the
 * matching entries in `objektBatch` in place so the caller's upsert picks up
 * the corrected transferable value in the same write. Every pending update is
 * stamped; together they can only turn the chain read false (`transferableAfterRead`).
 */
async function applyPendingTransferabilityUpdates(
  ctx: ProcessorContext<Store>,
  objektBatch: Map<string, Objekt>,
  newlyMintedIds: string[],
  readBlocks: ReadonlyMap<string, number>,
) {
  const pending = await ctx.store.find(TransferabilityUpdate, {
    where: newlyMintedIds.map((tokenId) => ({ tokenId, appliedAt: IsNull() })),
    order: { blockNumber: "ASC", transactionIndex: "ASC" },
  });
  if (pending.length === 0) {
    return;
  }

  const byTokenId = Map.groupBy(pending, (update) => update.tokenId);

  const now = new Date();
  for (const update of pending) {
    update.appliedAt = now;
  }
  await ctx.store.upsert(pending);

  for (const [tokenId, updates] of byTokenId) {
    const objekt = objektBatch.get(tokenId);
    const readBlock = readBlocks.get(tokenId);
    if (!objekt || readBlock === undefined) continue;
    objekt.transferable = transferableAfterRead(
      { readBlock, transferable: objekt.transferable },
      updates,
    );
  }
}

const EXCLUDE = Object.values(Addresses);

/**
 * Update como balance.
 */
async function handleComoBalanceUpdate(
  ctx: ProcessorContext<Store>,
  buffer: Map<string, ComoBalance>,
  event: ComoBalanceEvent,
) {
  const toUpdate: ComoBalance[] = [];

  if (EXCLUDE.includes(event.from) === false) {
    const from = await getBalance(ctx, buffer, event.from, event.tokenId);

    from.amount -= event.value;
    toUpdate.push(from);
  }

  if (EXCLUDE.includes(event.to) === false) {
    const to = await getBalance(ctx, buffer, event.to, event.tokenId);

    to.amount += event.value;
    toUpdate.push(to);
  }

  return toUpdate;
}

/**
 * For the sake of not being able to mess this up.
 */
function balanceKey({ owner, tokenId }: { owner: string; tokenId: number }) {
  return `${owner}-${tokenId}`;
}

/**
 * Fetch a como balance from the buffer, db or create a new one.
 */
async function getBalance(
  ctx: ProcessorContext<Store>,
  buffer: Map<string, ComoBalance>,
  owner: string,
  tokenId: number,
) {
  let balance = buffer.get(balanceKey({ owner, tokenId }));

  // fetch from db
  if (!balance) {
    balance = await ctx.store.get(ComoBalance, {
      where: { owner, tokenId },
    });
  }

  // create
  if (!balance) {
    balance = new ComoBalance({
      id: Bun.randomUUIDv7(),
      tokenId: tokenId,
      owner: owner,
      amount: BigInt(0),
    });
  }

  return balance;
}

/**
 * Create a new vote row.
 */
function handleVoteCreation(event: VoteEvent) {
  return new Vote({
    id: Bun.randomUUIDv7(),
    from: event.from,
    createdAt: new Date(event.timestamp),
    tokenId: event.tokenId,
    pollId: event.pollId,
    amount: event.tokenAmount,
    blockNumber: event.blockNumber,
    logIndex: event.logIndex,
    hash: event.hash,
    candidateId: null,
  });
}

/**
 * Match reveals to votes and update candidateId.
 */
async function handleReveals(ctx: ProcessorContext<Store>, reveals: RevealFunction[]) {
  // Group reveals by (tokenId, pollId)
  const grouped = new Map<string, RevealFunction[]>();
  for (const reveal of reveals) {
    const key = `${reveal.tokenId}-${reveal.pollId}`;
    const existing = grouped.get(key) ?? [];
    existing.push(reveal);
    grouped.set(key, existing);
  }

  for (const [key, pollReveals] of grouped) {
    const [tokenId, pollId] = key.split("-").map(Number);

    // Get all votes for this poll, ordered by position (blockNumber, logIndex)
    const votes = await ctx.store.find(Vote, {
      where: { tokenId, pollId },
      order: { blockNumber: "ASC", logIndex: "ASC" },
    });

    // Match each reveal to its vote by position
    const toUpdate: Vote[] = [];
    for (const reveal of pollReveals) {
      const vote = votes[reveal.position];
      if (vote && vote.candidateId === null) {
        vote.candidateId = reveal.candidateId;
        toUpdate.push(vote);
      }
    }

    if (toUpdate.length > 0) {
      await ctx.store.upsert(toUpdate);
    }
  }
}
