import { addr, Addresses } from "@repo/lib";

export type ReceiptLog = { address: string; topics: string[]; data: string };

const USER_OPERATION_EVENT = "0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f";
const TRANSFER = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const TRANSFER_SINGLE = "0xc3d58168c5ae7397731d063d5bbf3d657854427343f4c083240f7aacaa2d0f62";
const NOBODY = `0x${"0".repeat(64)}`;

const endsOperation = (log: ReceiptLog) => log.topics[0] === USER_OPERATION_EVENT;

/**
 * Whether the objekt's owner got COMO in the same user operation as the objekt. One transaction
 * carries several people's operations, and each ends with its own `UserOperationEvent`.
 */
export function withComo(logs: ReceiptLog[], tokenId: string) {
  const minted = logs.findIndex(
    ({ address, topics }) =>
      addr(address) === Addresses.OBJEKT &&
      topics[0] === TRANSFER &&
      topics[1] === NOBODY &&
      BigInt(topics[3]!) === BigInt(tokenId),
  );
  if (minted === -1) throw new Error(`the receipt does not mint ${tokenId}`);
  const owner = logs[minted]!.topics[2];
  const start = logs.slice(0, minted).findLastIndex(endsOperation) + 1;
  const length = logs.slice(minted).findIndex(endsOperation);
  const operation = logs.slice(start, length === -1 ? undefined : minted + length);
  return operation.some(
    ({ address, topics, data }) =>
      addr(address) === Addresses.COMO &&
      topics[0] === TRANSFER_SINGLE &&
      topics[2] === NOBODY &&
      topics[3] === owner &&
      // the id, then the amount, which is 0 for some spins
      BigInt(`0x${data.slice(66)}`) > 0n,
  );
}
