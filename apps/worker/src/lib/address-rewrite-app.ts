/**
 * Plans of `script/apply-address-map.ts --app` (openspec `base-chain-migration`, design
 * Decision 8). Addresses are compared lowercased, as the citext columns compare them.
 */

/** Abstract address → Base address, both lowercased. */
export type AddressMap = ReadonlyMap<string, string>;

export type Profile = {
  id: number;
  address: string;
  nickname: string | null;
  userId: string | null;
  linkedAt: string | null;
  isDefault: boolean;
  bannerImgUrl: string | null;
  bannerImgType: string | null;
  bannerUpdatedAt: string | null;
  bio: string | null;
  gridColumns: number | null;
  cosmoId: number | null;
  lastCosmoCheck: string | null;
};

type SkippedEntry = {
  abstract: string;
  base: string;
  reason: "both-linked" | "shared-target";
  abstractUser?: string;
  baseUser?: string;
};

type ProfileMerge = { keepId: number; deleteId: number; set: Omit<Profile, "id"> };

export type ProfilePlan = {
  /** entries whose rows the rewrite leaves untouched in every table */
  skipped: SkippedEntry[];
  /** the entries every other table is rewritten for */
  applied: Map<string, string>;
  moves: { id: number; address: string }[];
  merges: ProfileMerge[];
};

const lower = (address: string) => address.toLowerCase();

/**
 * Plans `user_address` per entry: no row at the old address leaves the profile at the new one as
 * it is; no row at the new address moves the old row; a row at both merges them into the old row's
 * id, keeping its link, banner, bio and settings and taking the new row's nickname, Cosmo id and
 * last check. Two rows linked to different accounts skip the entry, and so does every entry of a
 * Base address that two Abstract addresses map to: those are left for the owner, in every table.
 */
export function planProfiles(map: AddressMap, profiles: readonly Profile[]): ProfilePlan {
  const byAddress = new Map(profiles.map((p) => [lower(p.address), p]));
  const sources = new Map<string, number>();
  for (const base of map.values()) sources.set(base, (sources.get(base) ?? 0) + 1);

  const plan: ProfilePlan = { skipped: [], applied: new Map(), moves: [], merges: [] };
  for (const [abstract, base] of map) {
    if ((sources.get(base) ?? 0) > 1) {
      plan.skipped.push({ abstract, base, reason: "shared-target" });
      continue;
    }
    const old = byAddress.get(abstract);
    const now = byAddress.get(base);
    if (old?.userId && now?.userId && old.userId !== now.userId) {
      plan.skipped.push({
        abstract,
        base,
        reason: "both-linked",
        abstractUser: old.userId,
        baseUser: now.userId,
      });
      continue;
    }
    plan.applied.set(abstract, base);
    if (!old) continue;
    if (!now) {
      plan.moves.push({ id: old.id, address: base });
      continue;
    }
    plan.merges.push({ keepId: old.id, deleteId: now.id, set: mergeProfile(old, now, base) });
  }
  return plan;
}

/**
 * The merged row. The link comes from whichever row has one (one account at most, or the same
 * one); banner, bio and grid from the old row unless it has none; nickname, Cosmo id and last
 * check from the new row, which Cosmo answered for after the freeze.
 */
function mergeProfile(old: Profile, now: Profile, address: string): Omit<Profile, "id"> {
  const link = old.userId ? old : now;
  const banner = old.bannerImgUrl ? old : now;
  return {
    address,
    nickname: now.nickname ?? old.nickname,
    cosmoId: now.cosmoId ?? old.cosmoId,
    lastCosmoCheck: now.lastCosmoCheck ?? old.lastCosmoCheck,
    userId: link.userId,
    linkedAt: link.linkedAt,
    isDefault: old.userId && now.userId ? old.isDefault || now.isDefault : link.isDefault,
    bannerImgUrl: banner.bannerImgUrl,
    bannerImgType: banner.bannerImgType,
    bannerUpdatedAt: banner.bannerUpdatedAt,
    bio: old.bio ?? now.bio,
    gridColumns: old.gridColumns ?? now.gridColumns,
  };
}

export type TokenRow = { id: number; address: string; tokenId: number };

/**
 * Pins and locks: each old-address row moves to the new address. The same token under both
 * addresses is a unique conflict, and the old-address row wins: the new-address row is deleted.
 */
export function planTokenRows(map: AddressMap, rows: readonly TokenRow[]) {
  const atNew = new Map<string, number>();
  for (const row of rows) atNew.set(`${lower(row.address)}:${row.tokenId}`, row.id);
  const deletes: number[] = [];
  const moves: { id: number; address: string }[] = [];
  for (const row of rows) {
    const base = map.get(lower(row.address));
    if (base === undefined) continue;
    const clash = atNew.get(`${base}:${row.tokenId}`);
    if (clash !== undefined) deletes.push(clash);
    moves.push({ id: row.id, address: base });
  }
  return { deletes, moves };
}

export type ListRow = { id: number; profileAddress: string; profileSlug: string | null };

/**
 * `lists.profile_address`: a list moves unless a list at the new address holds its profile slug
 * (`lists_profile_slug_idx`); that one stays where it is and is reported.
 */
export function planLists(map: AddressMap, rows: readonly ListRow[]) {
  const slugs = new Set(
    rows.flatMap((r) =>
      r.profileSlug === null ? [] : [`${lower(r.profileAddress)}:${r.profileSlug}`],
    ),
  );
  const moves: { id: number; address: string }[] = [];
  const conflicts: { id: number; address: string; slug: string }[] = [];
  for (const row of rows) {
    const base = map.get(lower(row.profileAddress));
    if (base === undefined) continue;
    if (row.profileSlug !== null && slugs.has(`${base}:${row.profileSlug}`)) {
      conflicts.push({ id: row.id, address: lower(row.profileAddress), slug: row.profileSlug });
    } else moves.push({ id: row.id, address: base });
  }
  return { moves, conflicts };
}

/** A trade leg's address list with every mapped address replaced, or null when none is mapped. */
export function rewriteAddresses(map: AddressMap, addresses: readonly string[]) {
  let changed = false;
  const next = addresses.map((address) => {
    const base = map.get(lower(address));
    if (base === undefined) return address;
    changed = true;
    return base;
  });
  return changed ? next : null;
}

export type SessionAction = "move" | "reseal" | "dead" | "taken";

/**
 * A mapped Cosmo session: a dead one (no cookie) only moves; a live one is sealed again for the new
 * address when it opens under the old one, and is marked dead when it does not. A session already
 * stored for the new address keeps this one where it is (`cosmo_address` is unique).
 */
export function sessionAction(session: {
  sealed: boolean;
  opened: boolean;
  targetTaken: boolean;
}): SessionAction {
  if (session.targetTaken) return "taken";
  if (!session.sealed) return "move";
  return session.opened ? "reseal" : "dead";
}
