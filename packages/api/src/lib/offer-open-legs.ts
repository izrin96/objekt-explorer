import { copyVersion, type ObjektVersion } from "@repo/lib/reprint";

import { chosenBy, type ReceiveTrade } from "./offer-receive-at";

type Leg = { slug: string; objektId: string | null };

type GivingRow = Leg & { fromAddresses: readonly string[] };

type ComingRow = Leg &
  Pick<ReceiveTrade, "userA" | "userB" | "receiveA" | "receiveB"> & {
    tradeId: number;
    toAddresses: readonly string[];
  };

/** `giving` and `coming` are the open legs of trades in progress from and to `me`. */
export function openLegsView({
  me,
  address,
  giving,
  coming,
  copies,
  versioned,
}: {
  me: string;
  address: string;
  giving: readonly GivingRow[];
  coming: readonly ComingRow[];
  copies: ReadonlyMap<string, { reprint: boolean; mintedAt: string }>;
  /** collections that can be a reprint */
  versioned: ReadonlySet<string>;
}) {
  const tokenIds: string[] = [];
  const anyCopy = new Map<string, number>();
  for (const { objektId, slug, fromAddresses } of giving) {
    if (objektId !== null) tokenIds.push(objektId);
    else if (fromAddresses.includes(address)) anyCopy.set(slug, (anyCopy.get(slug) ?? 0) + 1);
  }

  const version = ({ objektId, slug }: Leg): ObjektVersion | null => {
    if (objektId === null) return null;
    if (!versioned.has(slug)) return "original";
    const copy = copies.get(objektId);
    return copy ? copyVersion(copy) : null;
  };

  const arriving = [...Map.groupBy(coming, (row) => row.tradeId).values()].flatMap((rows) => {
    const chosen = chosenBy(
      {
        ...rows[0]!,
        status: "in_progress",
        legs: rows.map(({ toAddresses }) => ({ toUserId: me, toAddresses })),
      },
      me,
    );
    return chosen === null || chosen === address
      ? rows.filter((row) => row.toAddresses.includes(address))
      : [];
  });

  return {
    giving: { tokenIds, anyCopy: Array.from(anyCopy, ([slug, count]) => ({ slug, count })) },
    coming: arriving.map((row) => ({ slug: row.slug, version: version(row) })),
  };
}
