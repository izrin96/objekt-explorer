import { Addresses } from "@repo/lib";

type Time = Date | string;

export type TransferableObjekt = {
  transferable: boolean;
  owner: string;
  receivedAt: Time;
  slug: string;
  newerChange: boolean;
} | null;

export type TransferableRead = {
  tokenId: string;
  slug: string;
  transferable: boolean;
  nonTransferableReason: string | null;
  usedForGrid: boolean;
  observedAt: Time;
  receivedAt: Time | null;
  chainHeight: number;
};

export type TransferableMode = { untransferable: boolean; transferable: boolean };

export type JudgedOutcome =
  | "missing"
  | "moved"
  | "chain_newer"
  | "spin"
  | "matched"
  | "report_untransferable"
  | "report_transferable"
  | "write_untransferable"
  | "write_transferable";

export type StoredOutcome =
  | Exclude<JudgedOutcome, "write_untransferable" | "write_transferable">
  | "written_untransferable"
  | "written_transferable"
  | "raced";

const time = (t: Time) => new Date(t).getTime();

export function judgeTransferable(
  objekt: TransferableObjekt,
  read: TransferableRead,
  mode: TransferableMode,
): JudgedOutcome {
  if (!objekt || objekt.slug !== read.slug || read.receivedAt === null) return "missing";
  if (time(objekt.receivedAt) !== time(read.receivedAt)) return "moved";
  if (objekt.newerChange) return "chain_newer";
  if (objekt.owner.toLowerCase() === Addresses.SPIN.toLowerCase()) return "spin";
  if (objekt.transferable === read.transferable) return "matched";
  if (read.transferable) return mode.transferable ? "write_transferable" : "report_transferable";
  return mode.untransferable && read.usedForGrid ? "write_untransferable" : "report_untransferable";
}

export const BREAKER_CAP = 200;
export const BREAKER_SHARE = 0.2;
export const BREAKER_FLOOR = 50;

export function transferableBreaker(planned: number, judged: number) {
  const limit = Math.min(BREAKER_CAP, Math.max(BREAKER_FLOOR, Math.floor(judged * BREAKER_SHARE)));
  return { tripped: planned > limit, limit };
}

export function settleOutcome(judged: JudgedOutcome, landed: boolean): StoredOutcome {
  if (judged === "write_untransferable") return landed ? "written_untransferable" : "raced";
  if (judged === "write_transferable") return landed ? "written_transferable" : "raced";
  return judged;
}

export function confirmationOf(
  outcome: StoredOutcome,
  read: TransferableRead,
  objekt: NonNullable<TransferableObjekt>,
) {
  if (outcome !== "matched" && !outcome.startsWith("written_")) return null;
  return {
    tokenId: read.tokenId,
    transferable: read.transferable,
    observedAt: read.observedAt,
    chainHeight: read.chainHeight,
    receivedAt: objekt.receivedAt,
  };
}

export function outcomeCounts(outcomes: readonly string[]) {
  const counts: Record<string, number> = {};
  for (const o of outcomes) counts[o] = (counts[o] ?? 0) + 1;
  return counts;
}
