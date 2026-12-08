import { addr, Addresses } from "@repo/lib";
import type { BlockData } from "@subsquid/evm-processor";

import * as ABI_COMO from "./abi/como";
import * as ABI_GRAVITY from "./abi/gravity";
import * as ABI_OBJEKT from "./abi/objekt";
import { contractCalls, revealFunctions, transferabilityUpdates } from "./contract-calls";
import { Transfer } from "./model";
import type { Fields, Log } from "./processor";

/**
 * Parse incoming blocks.
 */
export function parseBlocks(blocks: BlockData<Fields>[]) {
  const logs = blocks.flatMap((block) => block.logs);
  const calls = contractCalls(blocks);

  return {
    // objekt transfers
    transfers: logs
      .map(parseTransferEvent)
      .filter((e) => e !== undefined)
      .map((event) => ({
        transfer: new Transfer({
          id: Bun.randomUUIDv7(),
          from: event.from,
          to: event.to,
          timestamp: new Date(event.timestamp),
          tokenId: event.tokenId,
          hash: event.hash,
        }),
        blockNumber: event.blockNumber,
        blockHash: event.blockHash,
        transactionIndex: event.transactionIndex,
        logIndex: event.logIndex,
      })),

    // objekt transferability updates, sent directly or inside user operations
    transferability: transferabilityUpdates(calls),

    // como balance updates
    comoBalanceUpdates: logs
      .filter((log) => addr(Addresses.COMO) === addr(log.address))
      .flatMap(parseComoBalanceEvents),

    // vote creations
    votes: logs
      .filter((log) => addr(Addresses.GRAVITY) === addr(log.address))
      .map(parseVote)
      .filter((e) => e !== undefined),

    // reveal functions, sent directly or inside user operations
    reveals: revealFunctions(calls),
  };
}

export type TransferEvent = {
  hash: string;
  contract: string;
  from: string;
  to: string;
  tokenId: string;
  timestamp: number;
  blockNumber: number;
  blockHash: string;
  transactionIndex: number;
  logIndex: number;
};

/**
 * Parse a log into a Transfer.
 */
export function parseTransferEvent(log: Log): TransferEvent | undefined {
  try {
    if (log.topics[0] === ABI_OBJEKT.events.Transfer.topic) {
      const event = ABI_OBJEKT.events.Transfer.decode(log);
      return {
        hash: log.transactionHash,
        from: addr(event.from),
        to: addr(event.to),
        contract: addr(log.address),
        tokenId: event.tokenId.toString(),
        timestamp: log.block.timestamp,
        blockNumber: log.block.height,
        blockHash: log.block.hash,
        transactionIndex: log.transactionIndex,
        logIndex: log.logIndex,
      };
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export type ComoBalanceEvent = {
  hash: string;
  tokenId: number;
  from: string;
  to: string;
  value: bigint;
  timestamp: number;
};

/**
 * Parse a log into ComoBalanceEvents.
 */
export function parseComoBalanceEvents(log: Log): ComoBalanceEvent[] {
  try {
    switch (log.topics[0]) {
      // handle single token transfers
      case ABI_COMO.events.TransferSingle.topic: {
        const event = ABI_COMO.events.TransferSingle.decode(log);
        return [
          {
            hash: log.transactionHash,
            from: addr(event.from),
            to: addr(event.to),
            tokenId: Number(event.id),
            value: event.value,
            timestamp: log.block.timestamp,
          },
        ];
      }
      // handle batch token transfers
      case ABI_COMO.events.TransferBatch.topic: {
        const event = ABI_COMO.events.TransferBatch.decode(log);
        const events: ComoBalanceEvent[] = [];

        for (let i = 0; i < event.ids.length; i++) {
          const value = event.values[i];
          if (!value) {
            continue;
          }

          events.push({
            hash: log.transactionHash,
            from: addr(event.from),
            to: addr(event.to),
            tokenId: Number(event.ids[i]),
            value,
            timestamp: log.block.timestamp,
          });
        }
        return events;
      }
      // ?
      default:
        return [];
    }
  } catch {
    return [];
  }
}

export type VoteEvent = {
  hash: string;
  id: string;
  from: string;
  timestamp: number;
  tokenId: number;
  pollId: number;
  tokenAmount: bigint;
  blockNumber: number;
  logIndex: number;
};

/**
 * Parse a log into a vote.
 */
export function parseVote(log: Log): VoteEvent | undefined {
  try {
    const event = ABI_GRAVITY.events.Voted.decode(log);

    return {
      hash: log.transactionHash,
      id: log.id,
      from: addr(event.voter),
      timestamp: log.block.timestamp,
      tokenId: Number(event.tokenId),
      pollId: Number(event.pollId),
      tokenAmount: event.tokenAmount,
      blockNumber: log.block.height,
      logIndex: log.logIndex,
    };
  } catch {
    return undefined;
  }
}
