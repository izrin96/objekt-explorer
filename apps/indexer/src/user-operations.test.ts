import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import { executeBatch, handleOps } from "./abi/entry-point";
import * as ABI_GRAVITY from "./abi/gravity";
import * as ABI_OBJEKT from "./abi/objekt";
import { parseUserOperations } from "./user-operations";
import { MINT_OP, REVEAL_OP, TRANSFERABILITY_OP } from "./user-operations.fixtures";

const transferability = ABI_OBJEKT.functions.batchUpdateObjektTransferability;

/** A copy of an event whose `success` word reads false. */
function failed(event: { topics: string[]; data: string }) {
  const words = event.data.slice(2).match(/.{64}/g)!;
  words[1] = "0".repeat(64);
  return { ...event, data: `0x${words.join("")}` };
}

describe("parseUserOperations", () => {
  test("a successful operation gives its account's call", () => {
    const calls = parseUserOperations(TRANSFERABILITY_OP.input, [TRANSFERABILITY_OP.event]);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.target).toBe(Addresses.OBJEKT);
    expect(transferability.decode(calls[0]!.data)).toEqual({
      tokenIds: [
        31621524n,
        31621537n,
        31621538n,
        31621541n,
        31621542n,
        31621544n,
        31621546n,
        31621547n,
      ],
      transferable: false,
    });
  });

  test("a reveal comes out whole", () => {
    const [call] = parseUserOperations(REVEAL_OP.input, [REVEAL_OP.event]);
    expect(call!.target).toBe(Addresses.GRAVITY);
    const reveal = ABI_GRAVITY.functions.reveal.decode(call!.data);
    expect(reveal.pollId).toBe(302n);
    expect(reveal.data.map((d) => d.votedCandidateId)).toEqual([2n, 0n, 1n, 1n]);
  });

  // no Cosmo operation failed between blocks 67,080,000 and 67,568,984, so the event is a real one
  // with its success word set to false
  test("a failed operation gives nothing", () => {
    expect(
      parseUserOperations(TRANSFERABILITY_OP.input, [failed(TRANSFERABILITY_OP.event)]),
    ).toEqual([]);
  });

  test("an operation calling another contract keeps that target", () => {
    const calls = parseUserOperations(MINT_OP.input, [MINT_OP.event]);
    expect(calls.map((c) => [c.target, c.data.slice(0, 10)])).toEqual([
      ["0xd1bd007de31ba37a69a19b9db4fcd42afa53a928", "0xab9b7136"],
    ]);
  });

  test("an operation with no event among the logs gives nothing", () => {
    expect(parseUserOperations(TRANSFERABILITY_OP.input, [REVEAL_OP.event])).toEqual([]);
    expect(parseUserOperations(TRANSFERABILITY_OP.input, [])).toEqual([]);
  });

  test("a transaction that is not handleOps gives nothing", () => {
    expect(parseUserOperations("0xbf62c2e8", [TRANSFERABILITY_OP.event])).toEqual([]);
  });

  // Cosmo has sent no executeBatch yet: the real operation, its call rewrapped in the batch form
  test("a batch call gives each inner call in order", () => {
    const [inner] = parseUserOperations(TRANSFERABILITY_OP.input, [TRANSFERABILITY_OP.event]);
    const { ops, beneficiary } = handleOps.decode(TRANSFERABILITY_OP.input);
    const callData = executeBatch.encode({
      calls: [
        { target: Addresses.GRAVITY, value: 0n, data: "0x1234" },
        { target: Addresses.OBJEKT, value: 0n, data: inner!.data },
      ],
    });
    for (const op of ops) Object.assign(op, { callData });
    const input = handleOps.encode({ ops, beneficiary });
    expect(parseUserOperations(input, [TRANSFERABILITY_OP.event])).toEqual([
      { target: Addresses.GRAVITY, data: "0x1234" },
      { target: Addresses.OBJEKT, data: inner!.data },
    ]);
  });
});
