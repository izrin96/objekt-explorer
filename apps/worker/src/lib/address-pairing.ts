/**
 * Pairs Abstract wallets with their Base wallets for `script/build-address-map.ts`
 * (openspec `base-chain-migration`, design Decision 5). Every address here is lowercased.
 */

type MapSource = "objekt" | "nickname";
export type MapEntry = { base: string; source: MapSource };

/** One Abstract owner and the Base owners of its smallest and largest token (null: no answer). */
export type OwnerSample = { owner: string; low: string | null; high: string | null };

export type ObjektPairing = {
  entries: Map<string, MapEntry>;
  /** both sampled tokens in one Base wallet, or only one of them on Base */
  agreed: number;
  onlyOneOnBase: number;
  /** the two tokens in different wallets, settled because one side is another wallet's */
  resolved: { owner: string; chosen: string; other: string }[];
  /** the two tokens in different wallets and nothing settles it: no entry */
  ambiguous: { owner: string; low: string; high: string }[];
  /** neither token is on Base */
  nothingOnBase: string[];
  /** a candidate that can never be a map value: the spin or null address, or the wallet itself */
  rejected: { owner: string; base: string; reason: "reserved" | "self" }[];
};

const ADDRESS = /^0x[0-9a-f]{40}$/;

function isAddress(value: string) {
  return ADDRESS.test(value);
}

/**
 * Both sampled tokens agree → entry. They differ and exactly one side is not another wallet's new
 * wallet (a wallet whose own tokens agree on it) → that side. Otherwise no entry. `reserved` holds
 * the addresses never used as a map key or value (spin, null).
 */
export function pairByObjekts(
  samples: readonly OwnerSample[],
  reserved: ReadonlySet<string>,
): ObjektPairing {
  const result: ObjektPairing = {
    entries: new Map(),
    agreed: 0,
    onlyOneOnBase: 0,
    resolved: [],
    ambiguous: [],
    nothingOnBase: [],
    rejected: [],
  };
  const split: { owner: string; low: string; high: string }[] = [];

  for (const { owner, low, high } of samples) {
    if (reserved.has(owner)) continue;
    const candidates = [...new Set([low, high])].filter((base): base is string => {
      if (base === null) return false;
      if (reserved.has(base) || base === owner) {
        result.rejected.push({ owner, base, reason: reserved.has(base) ? "reserved" : "self" });
        return false;
      }
      return true;
    });
    if (candidates.length === 0) {
      if (low === null && high === null) result.nothingOnBase.push(owner);
      continue;
    }
    if (candidates.length === 1) {
      result.entries.set(owner, { base: candidates[0]!, source: "objekt" });
      if (low !== null && high !== null) result.agreed += 1;
      else result.onlyOneOnBase += 1;
      continue;
    }
    split.push({ owner, low: candidates[0]!, high: candidates[1]! });
  }

  // only wallets settled by agreement count as "another wallet's new wallet", so the order of the
  // split wallets never changes the outcome
  const settled = targetsOf(result.entries);
  const takenByOther = (base: string, owner: string) =>
    (settled.get(base) ?? []).some((other) => other !== owner);
  for (const { owner, low, high } of split) {
    const lowTaken = takenByOther(low, owner);
    const highTaken = takenByOther(high, owner);
    if (lowTaken === highTaken) {
      result.ambiguous.push({ owner, low, high });
      continue;
    }
    const chosen = lowTaken ? high : low;
    result.entries.set(owner, { base: chosen, source: "objekt" });
    result.resolved.push({ owner, chosen, other: lowTaken ? low : high });
  }
  return result;
}

/** Base wallet → the Abstract wallets mapped to it. */
function targetsOf(entries: ReadonlyMap<string, MapEntry>) {
  const targets = new Map<string, string[]>();
  for (const [owner, { base }] of entries) {
    const owners = targets.get(base);
    if (owners) owners.push(owner);
    else targets.set(base, [owner]);
  }
  return targets;
}

/** Base wallets that more than one Abstract wallet maps to. */
export function manyToOne(entries: ReadonlyMap<string, MapEntry>) {
  return [...targetsOf(entries)]
    .filter(([, owners]) => owners.length > 1)
    .map(([base, owners]) => ({ base, owners: owners.toSorted() }));
}

export type NicknamePairs = {
  /** pre-freeze address → the address that nickname is at now */
  pairs: Map<string, string>;
  /** nicknames at more than one address in either record: no pair */
  ambiguousBefore: number;
  ambiguousNow: number;
  /** pre-freeze nicknames found nowhere now */
  gone: number;
};

/**
 * A nickname at address A before the freeze and at a different address B now pairs A → B.
 * Nicknames compare case-insensitively, as `user_address.nickname` (citext) does.
 */
export function nicknamePairs(
  before: readonly (readonly [address: string, nickname: string])[],
  now: readonly (readonly [address: string, nickname: string])[],
): NicknamePairs {
  const index = (rows: typeof before) => {
    const byNickname = new Map<string, string | null>();
    for (const [address, nickname] of rows) {
      const key = nickname.toLowerCase();
      const seen = byNickname.get(key);
      if (seen === undefined) byNickname.set(key, address);
      else if (seen !== address) byNickname.set(key, null);
    }
    return byNickname;
  };
  const was = index(before);
  const is = index(now);
  const result: NicknamePairs = { pairs: new Map(), ambiguousBefore: 0, ambiguousNow: 0, gone: 0 };
  for (const [nickname, address] of was) {
    if (address === null) {
      result.ambiguousBefore += 1;
      continue;
    }
    const current = is.get(nickname);
    if (current === undefined) result.gone += 1;
    else if (current === null) result.ambiguousNow += 1;
    else if (current !== address) result.pairs.set(address, current);
  }
  return result;
}

export type NicknameCheck = {
  agreed: number;
  filled: number;
  /** the nickname pair disagrees with the objekt pair: the entry was removed */
  disagreements: { owner: string; objekt: string; nickname: string }[];
  /** the wallet holds objekts but has no objekt entry: nickname pairs only fill empty wallets */
  holderWithoutEntry: { owner: string; nickname: string }[];
  /** the nickname now sits at another Abstract wallet that holds objekts, or a reserved address */
  unusableTarget: { owner: string; nickname: string }[];
};

/**
 * Checks and fills `entries` in place: a nickname pair fills a wallet that holds no objekts, and
 * any disagreement with an objekt pair removes that entry. `holders` are the Abstract wallets that
 * held objekts at the freeze.
 */
export function applyNicknamePairs(
  entries: Map<string, MapEntry>,
  pairs: ReadonlyMap<string, string>,
  holders: ReadonlySet<string>,
  reserved: ReadonlySet<string>,
): NicknameCheck {
  const check: NicknameCheck = {
    agreed: 0,
    filled: 0,
    disagreements: [],
    holderWithoutEntry: [],
    unusableTarget: [],
  };
  for (const [owner, nickname] of pairs) {
    if (reserved.has(owner)) continue;
    const entry = entries.get(owner);
    if (entry) {
      if (entry.base === nickname) check.agreed += 1;
      else {
        entries.delete(owner);
        check.disagreements.push({ owner, objekt: entry.base, nickname });
      }
      continue;
    }
    if (reserved.has(nickname) || holders.has(nickname)) {
      check.unusableTarget.push({ owner, nickname });
    } else if (holders.has(owner)) {
      check.holderWithoutEntry.push({ owner, nickname });
    } else {
      entries.set(owner, { base: nickname, source: "nickname" });
      check.filled += 1;
    }
  }
  return check;
}

/** Splits a TSV of `address<TAB>nickname` lines, lowercasing the address; `#` lines are skipped. */
export function parseNicknamePairs(text: string) {
  const rows: [string, string][] = [];
  const bad: number[] = [];
  for (const [i, line] of text.split("\n").entries()) {
    if (line.trim() === "" || line.startsWith("#")) continue;
    const [address, nickname] = line.split("\t");
    const lower = address?.trim().toLowerCase() ?? "";
    if (!isAddress(lower) || !nickname || nickname === "\\N") bad.push(i + 1);
    else rows.push([lower, nickname.trim()]);
  }
  return { rows, bad };
}
