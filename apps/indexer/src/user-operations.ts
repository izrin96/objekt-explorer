import { addr } from "@repo/lib";

import { UserOperationEvent, execute, executeBatch, handleOps } from "./abi/entry-point";

export type InnerCall = { target: string; data: string };

type EventLog = { topics: string[]; data: string };

const opKey = (sender: string, nonce: bigint) => `${addr(sender)}:${nonce}`;

/**
 * The calls the accounts made in the successful operations of one `handleOps` transaction, in
 * operation order. An operation is tied to its `UserOperationEvent` by `(sender, nonce)`, which the
 * EntryPoint never lets repeat; an operation with no event among `logs` (another paymaster's, or a
 * failed one) gives nothing.
 */
export function parseUserOperations(input: string, logs: readonly EventLog[]): InnerCall[] {
  if (!input.startsWith(handleOps.sighash)) return [];

  const succeeded = new Set<string>();
  for (const log of logs) {
    if (log.topics[0] !== UserOperationEvent.topic) continue;
    const event = UserOperationEvent.decode(log);
    if (event.success) succeeded.add(opKey(event.sender, event.nonce));
  }
  if (succeeded.size === 0) return [];

  return handleOps
    .decode(input)
    .ops.filter((op) => succeeded.has(opKey(op.sender, op.nonce)))
    .flatMap((op) => accountCalls(op.callData));
}

function accountCalls(callData: string): InnerCall[] {
  if (callData.startsWith(execute.sighash)) {
    const { target, data } = execute.decode(callData);
    return [{ target: addr(target), data }];
  }
  if (callData.startsWith(executeBatch.sighash)) {
    return executeBatch
      .decode(callData)
      .calls.map(({ target, data }) => ({ target: addr(target), data }));
  }
  return [];
}
