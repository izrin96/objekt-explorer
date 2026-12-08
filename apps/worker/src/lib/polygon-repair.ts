/**
 * Plans of `script/repair-polygon-merge.ts` (openspec `base-chain-migration`, design Decision 11)
 * from the two files extracted out of the pre-merge dump.
 */

const ADDRESS = /^0x[0-9a-f]{40}$/;
const HASH = /^0x[0-9a-f]{64}$/;
const TOKEN = /^[0-9]+$/;

type Side = "from" | "to";

export type BlankSide = {
  objektId: string;
  timestamp: string;
  hash: string;
  side: Side;
  address: string;
};

export type ChangedPerson = {
  tokenId: string;
  polygonOwner: string;
  wallet: string;
  receiver: string;
  timestamp: string;
  hash: string;
};

function isTime(value: string) {
  return value.endsWith("Z") && !Number.isNaN(Date.parse(value));
}

function rows(text: string, columns: number) {
  const out: { line: number; cells: string[] }[] = [];
  for (const [i, line] of text.split("\n").entries()) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    const cells = line.split("\t").map((cell) => cell.trim());
    out.push({ line: i + 1, cells: cells.length === columns ? cells : [] });
  }
  return out;
}

/** `objekt_id, timestamp (UTC, ending in Z), hash, side (from|to), polygon address` per line. */
export function parseBlankSides(text: string) {
  const sides: BlankSide[] = [];
  const bad: number[] = [];
  for (const { line, cells } of rows(text, 5)) {
    const [objektId = "", timestamp = "", hash = "", side = "", address = ""] = cells;
    const lowered = address.toLowerCase();
    if (
      !TOKEN.test(objektId) ||
      !isTime(timestamp) ||
      hash === "" ||
      (side !== "from" && side !== "to") ||
      !ADDRESS.test(lowered)
    ) {
      bad.push(line);
      continue;
    }
    sides.push({ objektId, timestamp, hash, side, address: lowered });
  }
  return { sides, bad };
}

/**
 * `token_id, last polygon owner, its majority Abstract wallet, re-mint receiver, re-mint
 * timestamp (UTC, ending in Z), re-mint hash` per line.
 */
export function parseChangedPersons(text: string) {
  const tokens: ChangedPerson[] = [];
  const bad: number[] = [];
  for (const { line, cells } of rows(text, 6)) {
    const [tokenId = "", polygonOwner = "", wallet = "", receiver = "", timestamp = "", hash = ""] =
      cells.map((cell, i) => (i === 4 ? cell : cell.toLowerCase()));
    if (
      !TOKEN.test(tokenId) ||
      ![polygonOwner, wallet, receiver].every((x) => ADDRESS.test(x)) ||
      !isTime(timestamp) ||
      !HASH.test(hash)
    ) {
      bad.push(line);
      continue;
    }
    tokens.push({ tokenId, polygonOwner, wallet, receiver, timestamp, hash });
  }
  return { tokens, bad };
}

/** The key a blank side and its production row are matched by. */
export function rowKey(row: { objektId: string; timestamp: string; hash: string }) {
  return `${row.objektId}|${row.timestamp}|${row.hash}`;
}

export type ProductionRow = { id: string; from: string; to: string };

export type BlankPlan = {
  updates: { id: string; side: Side; address: string }[];
  alreadyFilled: number;
  /** the side holds another non-empty address: left alone and reported */
  otherAddress: { side: BlankSide; value: string }[];
  notFound: BlankSide[];
  ambiguous: BlankSide[];
};

/**
 * Each blank side whose production row (by objekt, time and hash) is found exactly once and still
 * holds `''` on that side gets the Polygon address; a filled side is left alone, so a second run
 * plans nothing.
 */
export function planBlankSides(
  sides: readonly BlankSide[],
  matches: ReadonlyMap<string, readonly ProductionRow[]>,
): BlankPlan {
  const plan: BlankPlan = {
    updates: [],
    alreadyFilled: 0,
    otherAddress: [],
    notFound: [],
    ambiguous: [],
  };
  for (const side of sides) {
    const found = matches.get(rowKey(side)) ?? [];
    if (found.length === 0) {
      plan.notFound.push(side);
      continue;
    }
    if (found.length > 1) {
      plan.ambiguous.push(side);
      continue;
    }
    const value = found[0]![side.side];
    if (value === "")
      plan.updates.push({ id: found[0]!.id, side: side.side, address: side.address });
    else if (value.toLowerCase() === side.address) plan.alreadyFilled += 1;
    else plan.otherAddress.push({ side, value });
  }
  return plan;
}

export type TokenState = { collectionId: string | null; hashExists: boolean };

export type ChangedPlan = {
  inserts: (ChangedPerson & { collectionId: string })[];
  hashExists: number;
  missingObjekt: string[];
  /** the receiver is the owner's own wallet: not a changed-person token */
  sameWallet: string[];
  duplicate: string[];
};

/**
 * One transfer from the last Polygon owner's majority wallet to the re-mint receiver per token,
 * unless the token already has a transfer with the re-mint's hash (a second run, or a row the
 * merge kept).
 */
export function planChangedPersons(
  tokens: readonly ChangedPerson[],
  state: ReadonlyMap<string, TokenState>,
): ChangedPlan {
  const plan: ChangedPlan = {
    inserts: [],
    hashExists: 0,
    missingObjekt: [],
    sameWallet: [],
    duplicate: [],
  };
  const seen = new Set<string>();
  for (const token of tokens) {
    if (seen.has(token.tokenId)) {
      plan.duplicate.push(token.tokenId);
      continue;
    }
    seen.add(token.tokenId);
    if (token.wallet === token.receiver) {
      plan.sameWallet.push(token.tokenId);
      continue;
    }
    const current = state.get(token.tokenId);
    if (!current || current.collectionId === null) {
      plan.missingObjekt.push(token.tokenId);
      continue;
    }
    if (current.hashExists) {
      plan.hashExists += 1;
      continue;
    }
    plan.inserts.push({ ...token, collectionId: current.collectionId });
  }
  return plan;
}
