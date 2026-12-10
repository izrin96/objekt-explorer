export const MULTICALL3 = "0xca11bde05977b3631167028862be2a173976ca11";

const AGGREGATE3 = "0x82ad56cb";
const IS_OBJEKT_TRANSFERABLE = "b2c03a50";
export const OWNER_OF = "6352211e";
const BOOL_WORD = /^0{63}[01]$/;
const ADDRESS_WORD = /^0{24}(?!0{40})[0-9a-f]{40}$/i;

const word = (value: bigint | number) => value.toString(16).padStart(64, "0");

export function encodeAggregate3(
  target: string,
  tokenIds: readonly string[],
  selector = IS_OBJEKT_TRANSFERABLE,
) {
  const address = word(BigInt(target));
  // each Call3 is 6 words: target, allowFailure, bytes offset, length, then 36 bytes padded to 2 words
  const callWords = 6;
  const offsets = tokenIds.map((_, i) => word((tokenIds.length + i * callWords) * 32));
  const calls = tokenIds.map((tokenId) => {
    const callData = `${selector}${word(BigInt(tokenId))}`.padEnd(2 * 64, "0");
    return `${address}${word(1)}${word(0x60)}${word(36)}${callData}`;
  });
  return `${AGGREGATE3}${word(32)}${word(tokenIds.length)}${offsets.join("")}${calls.join("")}`;
}

function decodeWords(result: string, count: number): (string | null)[] {
  const hex = result.startsWith("0x") ? result.slice(2) : result;
  const readWord = (byte: number) => {
    const slice = hex.slice(byte * 2, byte * 2 + 64);
    if (slice.length !== 64) throw new Error(`aggregate3 result ends at byte ${byte}`);
    return slice;
  };
  const readNumber = (byte: number) => Number.parseInt(readWord(byte), 16);

  const array = readNumber(0);
  const length = readNumber(array);
  if (length !== count) {
    throw new Error(`aggregate3 returned ${length} entries for ${count} calls`);
  }
  const words: (string | null)[] = [];
  for (let i = 0; i < length; i++) {
    const entry = array + 32 + readNumber(array + 32 + i * 32);
    const success = readNumber(entry) === 1;
    const data = entry + readNumber(entry + 32);
    words.push(success && readNumber(data) === 32 ? readWord(data + 32) : null);
  }
  return words;
}

export function decodeAggregate3(result: string, count: number): (boolean | null)[] {
  return decodeWords(result, count).map((value) =>
    value !== null && BOOL_WORD.test(value) ? value.endsWith("1") : null,
  );
}

/** Whether each token exists on the chain: `ownerOf` reverts for a token that is not minted. */
export function decodeMinted(result: string, count: number): boolean[] {
  return decodeWords(result, count).map((value) => value !== null && ADDRESS_WORD.test(value));
}

export type CheckedObjekt = { id: string; class: string | null; transferable: boolean };

type Direction = "true-in-db" | "false-in-db";

export type Mismatch<T extends CheckedObjekt = CheckedObjekt> = T & {
  chain: boolean;
  direction: Direction;
};

export function compareWithChain<T extends CheckedObjekt>(
  rows: readonly T[],
  chain: readonly (boolean | null)[],
) {
  if (chain.length !== rows.length) {
    throw new Error(`${chain.length} chain values for ${rows.length} objekts`);
  }
  const mismatches: Mismatch<T>[] = [];
  const skipped: string[] = [];
  for (const [i, row] of rows.entries()) {
    const value = chain[i];
    if (value === null || value === undefined) {
      skipped.push(row.id);
    } else if (value !== row.transferable) {
      mismatches.push({
        ...row,
        chain: value,
        direction: row.transferable ? "true-in-db" : "false-in-db",
      });
    }
  }
  return { mismatches, skipped };
}

export type Tally = Map<string, { checked: number; "true-in-db": number; "false-in-db": number }>;

export function addToTally(
  tally: Tally,
  rows: readonly CheckedObjekt[],
  mismatches: readonly Mismatch[],
) {
  const entry = (name: string | null) => {
    const key = name ?? "(no collection)";
    let counts = tally.get(key);
    if (!counts) {
      counts = { checked: 0, "true-in-db": 0, "false-in-db": 0 };
      tally.set(key, counts);
    }
    return counts;
  };
  for (const row of rows) entry(row.class).checked += 1;
  for (const mismatch of mismatches) entry(mismatch.class)[mismatch.direction] += 1;
  return tally;
}

export type CosmoRecord = {
  transferable: boolean;
  chainHeight: number;
  supersededAt: string | null;
  gridded: boolean;
};

export const HIGHEST_OLD_CHAIN_HEIGHT = 0;

/** Postgres `serialization_failure`, on the error or on the cause a query wrapper keeps. */
export function isSerializationFailure(error: unknown): boolean {
  for (let e = error, depth = 0; e && typeof e === "object" && depth < 4; depth++) {
    if ("code" in e && e.code === "40001") return true;
    e = "cause" in e ? e.cause : null;
  }
  return false;
}

export type CosmoHold = "apply" | "held" | "superseded";

export function cosmoHold(
  mismatch: { chain: boolean },
  record: CosmoRecord | null | undefined,
  newestBlock: number | null | undefined,
): CosmoHold {
  if (!record || record.supersededAt !== null || !record.gridded) return "apply";
  if (record.transferable === mismatch.chain) return "apply";
  if (newestBlock !== null && newestBlock !== undefined && newestBlock > record.chainHeight) {
    return "superseded";
  }
  return "held";
}

/** `isObjektTransferable` answers `false`, without reverting, for a token id the contract has not minted. */
export function settleMismatches<T extends Mismatch>(
  mismatches: readonly T[],
  minted: ReadonlySet<string>,
  closedByLatestChange: ReadonlySet<string>,
) {
  const apply: T[] = [];
  const notMinted: T[] = [];
  const keptClosed: T[] = [];
  for (const mismatch of mismatches) {
    if (!mismatch.chain && !minted.has(mismatch.id)) notMinted.push(mismatch);
    else if (mismatch.chain && closedByLatestChange.has(mismatch.id)) keptClosed.push(mismatch);
    else apply.push(mismatch);
  }
  return { apply, notMinted, keptClosed };
}

export type Outcome = "apply" | "updated" | "refused" | "held" | "not-minted" | "kept-closed";

export function outcomeLine(mismatch: Mismatch, outcome: Outcome) {
  return [mismatch.id, mismatch.class ?? "-", mismatch.transferable, mismatch.chain, outcome].join(
    "\t",
  );
}

const RECHECKED: ReadonlySet<string> = new Set<Outcome>(["apply", "refused"]);

/** The ids of an outcome file worth reading again: bare ids, and lines a write is still owed for. */
export function idsToRecheck(text: string) {
  const ids = new Set<string>();
  for (const line of text.split("\n")) {
    if (line === "" || line.startsWith("#")) continue;
    const fields = line.split("\t");
    const outcome = fields[4];
    if (outcome === undefined || RECHECKED.has(outcome)) ids.add(fields[0]!);
  }
  return [...ids];
}
