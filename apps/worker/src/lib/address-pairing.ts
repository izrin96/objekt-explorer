type MapSource = "objekt" | "nickname";
export type MapEntry = { base: string; source: MapSource };

export type OwnerSample = { owner: string; low: string | null; high: string | null };

export type ObjektPairing = {
  entries: Map<string, MapEntry>;
  agreed: number;
  onlyOneOnBase: number;
  resolved: { owner: string; chosen: string; other: string }[];
  ambiguous: { owner: string; low: string; high: string }[];
  nothingOnBase: string[];
  rejected: { owner: string; base: string; reason: "reserved" | "self" }[];
};

const ADDRESS = /^0x[0-9a-f]{40}$/;

function isAddress(value: string) {
  return ADDRESS.test(value);
}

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

function targetsOf(entries: ReadonlyMap<string, MapEntry>) {
  const targets = new Map<string, string[]>();
  for (const [owner, { base }] of entries) {
    const owners = targets.get(base);
    if (owners) owners.push(owner);
    else targets.set(base, [owner]);
  }
  return targets;
}

export function manyToOne(entries: ReadonlyMap<string, MapEntry>) {
  return [...targetsOf(entries)]
    .filter(([, owners]) => owners.length > 1)
    .map(([base, owners]) => ({ base, owners: owners.toSorted() }));
}

export type NicknamePairs = {
  pairs: Map<string, string>;
  ambiguousBefore: number;
  ambiguousNow: number;
  gone: number;
};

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
  disagreements: { owner: string; objekt: string; nickname: string }[];
  holderWithoutEntry: { owner: string; nickname: string }[];
  unusableTarget: { owner: string; nickname: string }[];
};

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
