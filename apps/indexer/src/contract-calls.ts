import { addr, Addresses } from "@repo/lib";

import { COSMO_PAYMASTER, ENTRY_POINT, UserOperationEvent } from "./abi/entry-point";
import * as ABI_GRAVITY from "./abi/gravity";
import * as ABI_OBJEKT from "./abi/objekt";
import { parseUserOperations } from "./user-operations";

const transferability = ABI_OBJEKT.functions.batchUpdateObjektTransferability;
const reveal = ABI_GRAVITY.functions.reveal;

type CallTransaction = {
  hash: string;
  to?: string;
  input: string;
  transactionIndex: number;
  block: { height: number };
};

type CallLog = {
  address: string;
  topics: string[];
  data: string;
  transactionIndex: number;
  transaction?: CallTransaction;
};

type CallBlock = { logs: CallLog[]; transactions: CallTransaction[] };

/** A call into a Cosmo contract, with the transaction that carried it. */
export type ContractCall = { tx: CallTransaction; target: string; data: string };

function isCosmoOperation(log: CallLog) {
  return (
    addr(log.address) === ENTRY_POINT &&
    log.topics[0] === UserOperationEvent.topic &&
    !!log.topics[3] &&
    addr(`0x${log.topics[3].slice(26)}`) === COSMO_PAYMASTER
  );
}

/**
 * Every call to the objekt and gravity contracts in these blocks, in chain order: a transaction
 * sent straight to the contract, or a call inside a successful Cosmo user operation. A transaction
 * to the EntryPoint is never one sent straight to a contract, so no call is read twice.
 */
export function contractCalls(blocks: CallBlock[]): ContractCall[] {
  const calls: ContractCall[] = [];
  for (const block of blocks) {
    const inBlock: ContractCall[] = [];
    for (const tx of block.transactions) {
      if (!tx.to) continue;
      const to = addr(tx.to);
      if (to === Addresses.OBJEKT || to === Addresses.GRAVITY) {
        inBlock.push({ tx, target: to, data: tx.input });
      }
    }

    const operations = Map.groupBy(
      block.logs.filter(isCosmoOperation),
      (log) => log.transactionIndex,
    );
    for (const [transactionIndex, logs] of operations) {
      const tx = logs[0]!.transaction;
      if (!tx) {
        throw new Error(`User operation log without its transaction (index ${transactionIndex})`);
      }
      for (const call of parseUserOperations(tx.input, logs)) {
        inBlock.push({ tx, ...call });
      }
    }

    // stable, so calls of one transaction keep their operation order
    inBlock.sort((a, b) => a.tx.transactionIndex - b.tx.transactionIndex);
    calls.push(...inBlock);
  }
  return calls;
}

export type TransferabilityUpdateEvent = {
  tokenId: string;
  transferable: boolean;
  blockNumber: number;
  transactionIndex: number;
  hash: string;
};

/**
 * The transferability changes among these calls.
 */
export function transferabilityUpdates(calls: ContractCall[]): TransferabilityUpdateEvent[] {
  return calls
    .filter((call) => call.target === Addresses.OBJEKT && transferability.is(call.data))
    .flatMap(parseTransferabilityUpdate);
}

function parseTransferabilityUpdate({ tx, data }: ContractCall): TransferabilityUpdateEvent[] {
  try {
    const { tokenIds, transferable } = transferability.decode(data);

    return tokenIds.map((tokenId) => ({
      tokenId: tokenId.toString(),
      transferable: transferable,
      blockNumber: tx.block.height,
      transactionIndex: tx.transactionIndex,
      hash: tx.hash,
    }));
  } catch {
    return [];
  }
}

export type RevealFunction = {
  tokenId: number;
  pollId: number;
  candidateId: number;
  position: number;
};

/**
 * The gravity reveals among these calls.
 */
export function revealFunctions(calls: ContractCall[]): RevealFunction[] {
  return calls
    .filter((call) => call.target === Addresses.GRAVITY && reveal.is(call.data))
    .flatMap(parseRevealFunction);
}

function parseRevealFunction({ data: input }: ContractCall): RevealFunction[] {
  try {
    const { tokenId, pollId, data, offset } = reveal.decode(input);

    const reveals: RevealFunction[] = [];

    for (let i = 0; i < data.length; i++) {
      const revealData = data[i];
      if (!revealData) {
        continue;
      }

      reveals.push({
        tokenId: Number(tokenId),
        pollId: Number(pollId),
        candidateId: Number(revealData.votedCandidateId),
        position: Number(offset) + i,
      });
    }

    return reveals;
  } catch {
    return [];
  }
}
