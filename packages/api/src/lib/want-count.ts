import { OBJEKT_VERSIONS, type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { WANT_COUNT_MAX } from "../schemas/list";

type WantRow = { id: number; slug: string; ratio: number | null; note?: string | null };

/** The note a new row of a tile takes; `rows` come oldest first. */
const oldestNote = (rows: readonly { note?: string | null }[]) =>
  rows.find((row) => row.note)?.note ?? null;

/** The ids of every row on the tiles that `ids` are on. */
export function sameTileIds(
  rows: readonly { id: number; slug: string; version?: ObjektVersion | null }[],
  ids: ReadonlySet<number>,
) {
  const tileOf = (row: (typeof rows)[number]) => wantKey(row.slug, row.version);
  const tiles = new Set(rows.filter((row) => ids.has(row.id)).map(tileOf));
  return rows.filter((row) => tiles.has(tileOf(row))).map((row) => row.id);
}

const highestRatio = (rows: readonly { ratio: number | null }[]) =>
  rows.reduce<number | null>(
    (highest, { ratio }) => (ratio !== null && ratio > (highest ?? 0) ? ratio : highest),
    null,
  );

type Versioned = { version?: ObjektVersion | null };

export const hasExact = (rows: readonly Versioned[]) => rows.some((row) => row.version);

export const isWanted = (rows: readonly Versioned[], version: ObjektVersion | null) =>
  version === null ? rows.length > 0 : rows.some((row) => !row.version || row.version === version);

/**
 * `rows` come oldest first, and the oldest are the ones kept. `slugs` are Any tiles, `exact` the
 * tiles of one version; `missing` names them by `wantKey`.
 *
 * An added row copies the newest `createdAt`: it is the same want, not a new one, and a want newer
 * than a hide would alert past that hide.
 */
export function countChange<At>(
  rows: readonly (WantRow & Versioned & { createdAt: At })[],
  slugs: readonly string[],
  count: number,
  exact: Partial<Record<ObjektVersion, readonly string[]>> = {},
) {
  const byKey = Map.groupBy(rows, (row) => wantKey(row.slug, row.version));
  const tiles = new Map<string, { slug: string; version: ObjektVersion | null }>();
  for (const slug of slugs) tiles.set(slug, { slug, version: null });
  for (const version of OBJEKT_VERSIONS) {
    for (const slug of exact[version] ?? []) {
      tiles.set(wantKey(slug, version), { slug, version });
    }
  }

  const missing: string[] = [];
  const removeIds: number[] = [];
  const add: {
    slug: string;
    version?: ObjektVersion;
    ratio: number | null;
    note?: string;
    createdAt: At;
  }[] = [];
  const raised = new Map<string, number>();
  for (const [key, { slug, version }] of tiles) {
    const held = byKey.get(key);
    const newest = held?.at(-1);
    if (!held || !newest) {
      missing.push(key);
      continue;
    }
    raised.set(slug, (raised.get(slug) ?? 0) + count - held.length);
    removeIds.push(...held.slice(count).map((row) => row.id));
    const ratio = highestRatio(held);
    const note = oldestNote(held);
    for (let n = held.length; n < count; n++) {
      add.push({
        slug,
        ratio,
        createdAt: newest.createdAt,
        ...(version && { version }),
        ...(note && { note }),
      });
    }
  }
  // the limit is for a collection's versions together; lowering is never refused
  const overLimit = [...raised].some(
    ([slug, by]) => by > 0 && rows.filter((row) => row.slug === slug).length + by > WANT_COUNT_MAX,
  );
  return { missing, removeIds, add, ...(overLimit && { overLimit }) };
}

export type VersionTarget = { version: ObjektVersion | null } | Record<ObjektVersion, number>;

/**
 * Makes every row of each collection one version, or `original` and `reprint` rows of the counts
 * given. Rows are changed in place: a new id would count as a new want and alert sellers again.
 * `rows` come oldest first; a collection with none is counted in `skipped`.
 */
export function versionChange<At>(
  rows: readonly (WantRow & { version: ObjektVersion | null; createdAt: At })[],
  slugs: readonly string[],
  target: VersionTarget,
) {
  const bySlug = Map.groupBy(rows, (row) => row.slug);
  // an update with no `note` leaves the row's own
  const update: { id: number; version: ObjektVersion | null; note?: string | null }[] = [];
  const removeIds: number[] = [];
  const add: {
    slug: string;
    version: ObjektVersion;
    ratio: number | null;
    note?: string;
    createdAt: At;
  }[] = [];
  let skipped = 0;
  for (const slug of new Set(slugs)) {
    const held = bySlug.get(slug);
    if (!held) {
      skipped++;
      continue;
    }
    const heldNote = oldestNote(held);
    if ("version" in target) {
      const { version } = target;
      for (const row of held) {
        const gains = !row.note && heldNote;
        if (row.version === version && !gains) continue;
        update.push({ id: row.id, version, ...(gains && { note: heldNote }) });
      }
      continue;
    }
    // a tile already there keeps its note; one this makes takes the note it came from
    const tileNote = (version: ObjektVersion) => {
      const own = held.filter((row) => row.version === version);
      return own.length > 0 ? oldestNote(own) : undefined;
    };
    const notes = { original: tileNote("original"), reprint: tileNote("reprint") };
    const room = { original: target.original, reprint: target.reprint };
    const rest = held.filter(({ version }) => {
      if (!version || room[version] === 0) return true;
      room[version]--;
      return false;
    });
    for (const row of rest) {
      const version = OBJEKT_VERSIONS.find((v) => room[v] > 0);
      if (!version) removeIds.push(row.id);
      else {
        room[version]--;
        const own = row.note ?? null;
        const there = notes[version];
        // an Any row's tile goes away with it, so its note is never cleared
        const note =
          there === undefined ? (own ?? heldNote) : (there ?? (row.version ? null : own));
        update.push({ id: row.id, version, ...(note !== own && { note }) });
      }
    }
    const ratio = highestRatio(held);
    const { createdAt } = held.at(-1)!;
    for (const version of OBJEKT_VERSIONS) {
      const there = notes[version];
      const note = there === undefined ? heldNote : there;
      for (let n = 0; n < room[version]; n++) {
        add.push({ slug, version, ratio, createdAt, ...(note && { note }) });
      }
    }
  }
  return { update, removeIds, add, skipped };
}

/**
 * `versions` has one per slug. An exact one turns the collection's Any rows into it (`turn`, with
 * `turned` collections) before anything is added, and no Any is added beside an exact version.
 * With `topUp` the repeats of a collection and version say how many the list should hold, whatever
 * `skipDups` says.
 */
export function fitWants(
  slugs: readonly string[],
  held: readonly (Omit<WantRow, "id"> & Versioned & { id?: number })[],
  skipDups: boolean,
  versions: readonly (ObjektVersion | null)[] = [],
  topUp = false,
) {
  const bySlug = Map.groupBy(held, (row) => row.slug);
  const wants = new Map(
    [...bySlug].map(([slug, rows]) => [
      slug,
      rows.map(({ id, version, note }) => ({ id, version: version ?? null, note })),
    ]),
  );

  const named = new Set<string>();
  const turn: { id: number; version: ObjektVersion }[] = [];
  const unreported = new Set<string>();
  let turned = 0;
  for (const [i, slug] of slugs.entries()) {
    const version = versions[i];
    if (!version) continue;
    named.add(slug);
    const any = (wants.get(slug) ?? []).filter((row) => row.version === null);
    for (const row of any) {
      row.version = version;
      turn.push({ id: row.id!, version });
    }
    if (any.length > 0) {
      turned++;
      unreported.add(slug);
    }
  }

  const add: { slug: string; version?: ObjektVersion; ratio: number | null; note?: string }[] = [];
  let skipped = 0;
  let overLimit = 0;
  const heldBefore = new Map(
    [...wants].flatMap(([slug, rows]) =>
      [...Map.groupBy(rows, (row) => row.version)].map(
        ([version, same]) => [wantKey(slug, version), same.length] as const,
      ),
    ),
  );
  const repeats = new Map<string, number>();
  const over = new Set<string>();
  for (const [i, slug] of slugs.entries()) {
    const version = versions[i] ?? null;
    const rows = wants.get(slug) ?? [];
    wants.set(slug, rows);
    const key = wantKey(slug, version);
    const repeat = (repeats.get(key) ?? 0) + 1;
    repeats.set(key, repeat);
    if (version === null && (named.has(slug) || hasExact(rows))) skipped++;
    else if (topUp && repeat <= (heldBefore.get(key) ?? 0)) continue;
    else if (!topUp && skipDups && rows.some((row) => row.version === version)) {
      // a collection just turned is told as changed, not as already there too
      if (!unreported.delete(slug)) skipped++;
    } else if (rows.length >= WANT_COUNT_MAX) {
      overLimit++;
      over.add(slug);
    } else {
      const note = oldestNote(rows.filter((row) => row.version === version));
      rows.push({ id: undefined, version, note: undefined });
      add.push({
        slug,
        ratio: highestRatio(bySlug.get(slug) ?? []),
        ...(version && { version }),
        ...(note && { note }),
      });
    }
  }
  if (topUp) {
    const gained = new Set([...unreported, ...over, ...add.map((row) => row.slug)]);
    skipped = new Set(slugs.filter((slug) => !gained.has(slug))).size;
  }
  return { add, skipped, overLimit, ...(turned > 0 && { turn, turned }) };
}

type Version = ObjektVersion | null | undefined;

function fitting<T extends { version?: Version }>(wants: readonly T[], copy: Version) {
  return [
    ...(copy ? wants.filter((want) => want.version === copy) : []),
    ...wants.filter((want) => !want.version),
  ];
}

export function receivedRows(
  legs: readonly { userId: string; slug: string; verifiedAt: number; version?: Version }[],
  rows: readonly {
    id: number;
    userId: string;
    listId: number;
    slug: string;
    createdAt: number;
    version?: Version;
  }[],
) {
  const placeOf = (userId: string, slug: string) => JSON.stringify([userId, slug]);
  const delivered = Map.groupBy(
    legs.toSorted((a, b) => a.verifiedAt - b.verifiedAt),
    (leg) => placeOf(leg.userId, leg.slug),
  );
  const wants = Map.groupBy(
    rows.toSorted((a, b) => a.createdAt - b.createdAt || a.id - b.id),
    (row) => JSON.stringify([row.listId, row.slug]),
  );
  return [...wants.values()].flatMap((held) => {
    const { userId, slug } = held[0]!;
    const taken = new Set<number>();
    for (const leg of delivered.get(placeOf(userId, slug)) ?? []) {
      const row = fitting(held, leg.version).find(
        (want) => !taken.has(want.id) && want.createdAt < leg.verifiedAt,
      );
      if (row) taken.add(row.id);
    }
    return [...taken];
  });
}

/**
 * The lines the trade page offers to take off: per list and collection, each want a received copy
 * fits, with that version's count. `rows` are every hand-added entry, once per leg of its
 * collection; `before` says the entry is from before that leg verified.
 */
export function stillWantedRows<
  T extends {
    listId: number;
    collectionSlug: string;
    entryId: number;
    version: ObjektVersion | null;
    copy: Version;
    before: boolean;
  },
>(rows: readonly T[]) {
  const groups = Map.groupBy(rows, (row) => `${row.listId}:${row.collectionSlug}`);
  return [...groups.values()].flatMap((group) => {
    const lines = new Map<ObjektVersion | null, T & { count: number }>();
    for (const row of group) {
      if (!row.before) continue;
      const [fit] = fitting(
        group.filter((other) => other.before),
        row.copy,
      );
      if (!fit || lines.has(fit.version)) continue;
      const entries = group.filter((other) => other.version === fit.version);
      lines.set(fit.version, { ...fit, count: new Set(entries.map((e) => e.entryId)).size });
    }
    return [...lines.values()];
  });
}

export function firstCollections<Entry extends { collectionSlug: string | null }>(
  entries: readonly Entry[],
  limit: number,
) {
  const seen = new Map<string | null, Entry>();
  for (const entry of entries) {
    if (seen.size === limit) break;
    if (!seen.has(entry.collectionSlug)) seen.set(entry.collectionSlug, entry);
  }
  return [...seen.values()];
}
