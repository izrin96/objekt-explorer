import { addr, Addresses } from "@repo/lib";

export type HeldTransfer = {
  id: string;
  tokenId: string;
  from: string;
  to: string;
  timestamp: string;
  hash: string;
  blockNumber: number;
  logIndex: number;
};

export type HeldTransferability = {
  transferable: boolean;
  blockNumber: number;
  transactionIndex: number;
};

export function planReplay({
  rows,
  objekt,
  updates,
  transferable,
}: {
  rows: HeldTransfer[];
  objekt: { receivedAt: string } | null;
  updates: HeldTransferability[];
  transferable: boolean;
}) {
  const ordered = rows.toSorted((a, b) => a.blockNumber - b.blockNumber || a.logIndex - b.logIndex);
  const first = ordered[0];
  const newest = ordered.at(-1);
  if (!first || !newest) return null;

  const latest = updates
    .toSorted((a, b) => a.blockNumber - b.blockNumber || a.transactionIndex - b.transactionIndex)
    .at(-1);
  const mint = ordered.find((row) => row.from === Addresses.NULL) ?? first;
  const move = { owner: addr(newest.to), receivedAt: newest.timestamp };

  return {
    insert: objekt
      ? null
      : {
          ...move,
          mintedAt: mint.timestamp,
          transferable: latest?.transferable ?? transferable,
        },
    move: objekt && Date.parse(newest.timestamp) >= Date.parse(objekt.receivedAt) ? move : null,
    transferable: objekt ? (latest?.transferable ?? null) : null,
    transfers: ordered,
    outbox: ordered.filter((row) => row.from !== Addresses.NULL),
  };
}
