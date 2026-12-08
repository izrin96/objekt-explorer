import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import { ENTRY_POINT } from "./abi/entry-point";
import { contractCalls, revealFunctions, transferabilityUpdates } from "./contract-calls";
import { parseUserOperations } from "./user-operations";
import { REVEAL_OP, TRANSFERABILITY_OP } from "./user-operations.fixtures";

type Op = typeof TRANSFERABILITY_OP;

const TOKENS = [
  "31621524",
  "31621537",
  "31621538",
  "31621541",
  "31621542",
  "31621544",
  "31621546",
  "31621547",
];

function entryPointTx(op: Op) {
  return {
    hash: op.hash,
    to: ENTRY_POINT,
    input: op.input,
    transactionIndex: op.transactionIndex,
    block: { height: op.block },
  };
}

/** The block as the processor hands it over: the transaction, and its log carrying it. */
function operationBlock(op: Op, event = op.event) {
  const tx = entryPointTx(op);
  return {
    transactions: [tx],
    logs: [
      { address: ENTRY_POINT, ...event, transactionIndex: tx.transactionIndex, transaction: tx },
    ],
  };
}

/** The same change sent by an admin wallet straight to the objekt contract. */
function directTx(transactionIndex: number, height = TRANSFERABILITY_OP.block) {
  const [inner] = parseUserOperations(TRANSFERABILITY_OP.input, [TRANSFERABILITY_OP.event]);
  return {
    hash: `0x${"d".repeat(64)}`,
    to: Addresses.OBJEKT,
    input: inner!.data,
    transactionIndex,
    block: { height },
  };
}

describe("transferabilityUpdates", () => {
  test("a change inside a user operation takes its position from the parent transaction", () => {
    const updates = transferabilityUpdates(contractCalls([operationBlock(TRANSFERABILITY_OP)]));
    expect(updates.map((u) => u.tokenId)).toEqual(TOKENS);
    expect(updates[0]).toEqual({
      tokenId: TOKENS[0]!,
      transferable: false,
      blockNumber: 67520194,
      transactionIndex: 15,
      hash: TRANSFERABILITY_OP.hash,
    });
  });

  test("a change sent straight to the contract is read as before", () => {
    const updates = transferabilityUpdates(
      contractCalls([{ transactions: [directTx(3)], logs: [] }]),
    );
    expect(updates.map((u) => [u.tokenId, u.transactionIndex])).toEqual(TOKENS.map((t) => [t, 3]));
  });

  test("both ways in one block are read once each, in transaction order", () => {
    const block = operationBlock(TRANSFERABILITY_OP);
    block.transactions.push(directTx(2));
    const updates = transferabilityUpdates(contractCalls([block]));
    expect(updates).toHaveLength(16);
    expect(updates.map((u) => u.transactionIndex)).toEqual([
      ...TOKENS.map(() => 2),
      ...TOKENS.map(() => 15),
    ]);
  });

  test("a failed operation records nothing", () => {
    const words = TRANSFERABILITY_OP.event.data.slice(2).match(/.{64}/g)!;
    words[1] = "0".repeat(64);
    const event = { ...TRANSFERABILITY_OP.event, data: `0x${words.join("")}` };
    expect(
      transferabilityUpdates(contractCalls([operationBlock(TRANSFERABILITY_OP, event)])),
    ).toEqual([]);
  });

  test("an operation paid by another paymaster is not read", () => {
    const topics = [...TRANSFERABILITY_OP.event.topics];
    topics[3] = `0x${"0".repeat(24)}${"ab".repeat(20)}`;
    const event = { ...TRANSFERABILITY_OP.event, topics };
    expect(
      transferabilityUpdates(contractCalls([operationBlock(TRANSFERABILITY_OP, event)])),
    ).toEqual([]);
  });
});

describe("revealFunctions", () => {
  test("a reveal inside a user operation keeps each candidate's position", () => {
    expect(revealFunctions(contractCalls([operationBlock(REVEAL_OP)]))).toEqual([
      { tokenId: 2, pollId: 302, candidateId: 2, position: 0 },
      { tokenId: 2, pollId: 302, candidateId: 0, position: 1 },
      { tokenId: 2, pollId: 302, candidateId: 1, position: 2 },
      { tokenId: 2, pollId: 302, candidateId: 1, position: 3 },
    ]);
  });

  test("a transferability change is no reveal", () => {
    expect(revealFunctions(contractCalls([operationBlock(TRANSFERABILITY_OP)]))).toEqual([]);
  });
});
