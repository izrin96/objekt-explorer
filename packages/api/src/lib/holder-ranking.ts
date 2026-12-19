import type { HolderBucketKey, HoldersOutput } from "../schemas/collections";

export type RankedHolder = [address: string, copies: number, lowestSerial: number, rank: number];

export type Ranking = {
  summary: HoldersOutput["summary"];
  holders: RankedHolder[];
};

export type HolderCount = { owner: string; copies: number; lowestSerial: number | null };

function bucketOf(copies: number): HolderBucketKey {
  if (copies === 1) return "1";
  if (copies <= 4) return "2-4";
  if (copies <= 9) return "5-9";
  return "10+";
}

/**
 * Ranks holders by copies, most first, ties by lowest serial; equal counts share a rank and the
 * next rank skips. Addresses come out lowercased.
 */
export function rankHolders(rows: HolderCount[]): Ranking {
  const sorted = rows.toSorted(
    (a, b) => b.copies - a.copies || (a.lowestSerial ?? 0) - (b.lowestSerial ?? 0),
  );

  const buckets = new Map<HolderBucketKey, { holders: number; copies: number }>([
    ["1", { holders: 0, copies: 0 }],
    ["2-4", { holders: 0, copies: 0 }],
    ["5-9", { holders: 0, copies: 0 }],
    ["10+", { holders: 0, copies: 0 }],
  ]);

  let copies = 0;
  const holders: RankedHolder[] = [];
  for (const [index, row] of sorted.entries()) {
    const previous = holders[index - 1];
    const rank = previous && previous[1] === row.copies ? previous[3] : index + 1;
    holders.push([row.owner.toLowerCase(), row.copies, row.lowestSerial ?? 0, rank]);

    const bucket = buckets.get(bucketOf(row.copies))!;
    bucket.holders += 1;
    bucket.copies += row.copies;
    copies += row.copies;
  }

  return {
    summary: {
      holders: holders.length,
      copies,
      buckets: Array.from(buckets, ([key, { holders, copies }]) => ({ key, holders, copies })),
    },
    holders,
  };
}
