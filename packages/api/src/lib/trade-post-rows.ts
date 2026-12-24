export type PostId = number & { readonly __brand: "PostId" };

export type PostRow = {
  id: PostId;
  leadListId: number;
  wantListId: number | null;
  state: PostState;
};

export type PostState = {
  leadOnTrade: boolean;
  leadBumpedAt: string | null;
  wantOnTrade: boolean;
  wantBumpedAt: string | null;
  matchHave: boolean;
  matchSale: boolean;
  takesSwaps: boolean;
  openToOffers: boolean;
};

export type RowList = {
  id: number;
  listType: "have" | "sale" | "want";
  discoverable: boolean;
  linkedListId: number | null;
};

export type PostRowOps = {
  deletes: PostId[];
  /** `leadListId` is set only when the row changes its lead and keeps its id */
  updates: { id: PostId; leadListId?: number; wantListId: number | null }[];
  inserts: { leadListId: number; wantListId: number | null }[];
  moves: { from: PostId; to: PostId }[];
};

type RowWrites = Omit<PostRowOps, "moves">;

/** The writes that turn one person's `trade_post` rows into the rows their lists call for. A lead keeps its lowest row, so its post id stays. */
export function planPostRows(
  rows: readonly PostRow[],
  lists: readonly RowList[],
  live?: ReadonlySet<number>,
  post?: { row: PostId; lead?: number } | null,
  freed?: ReadonlySet<number>,
): PostRowOps {
  const byId = new Map(lists.map((list) => [list.id, list]));
  const ops: RowWrites = { deletes: [], updates: [], inserts: [] };

  const kept = new Map<number, PostRow>();
  for (const row of rows.toSorted((a, b) => a.id - b.id)) {
    if (kept.has(row.leadListId)) ops.deletes.push(row.id);
    else kept.set(row.leadListId, row);
  }

  const wantOf = new Map<number, number>();
  const taken = new Set<number>();
  for (const list of lists.toSorted((a, b) => a.id - b.id)) {
    if (list.listType === "want" || list.linkedListId === null) continue;
    const want = byId.get(list.linkedListId);
    if (want?.listType !== "want" || taken.has(want.id)) continue;
    wantOf.set(list.id, want.id);
    taken.add(want.id);
  }

  const ledBefore = new Set(
    rows.map((row) => row.leadListId).filter((id) => freed?.has(id) !== true),
  );
  const edited = post?.lead === undefined ? undefined : rows.find((row) => row.id === post.row);
  const handed =
    edited !== undefined &&
    kept.get(edited.leadListId) === edited &&
    edited.leadListId !== post!.lead &&
    edited.leadListId !== wantOf.get(post!.lead!);
  if (handed) {
    const lead = post!.lead!;
    const had = kept.get(lead);
    if (had) ops.deletes.push(had.id);
    kept.delete(edited.leadListId);
    kept.set(lead, edited);
  }

  for (const list of lists) {
    const row = kept.get(list.id);
    const wantListId = wantOf.get(list.id) ?? null;
    const leads =
      list.listType === "want"
        ? !taken.has(list.id) && (list.discoverable || ledBefore.has(list.id))
        : wantListId !== null || list.discoverable || ledBefore.has(list.id);
    if (!leads) continue;
    kept.delete(list.id);
    const wantRow = wantListId === null ? undefined : kept.get(wantListId);
    if (
      row &&
      wantRow &&
      !(handed && row === edited) &&
      (wantRow === edited || (live?.has(wantListId!) && !live.has(list.id)))
    ) {
      kept.delete(wantListId!);
      ops.deletes.push(row.id);
      ops.updates.push({ id: wantRow.id, leadListId: list.id, wantListId });
      continue;
    }
    if (!row) ops.inserts.push({ leadListId: list.id, wantListId });
    else if (row.leadListId !== list.id) {
      ops.updates.push({ id: row.id, leadListId: list.id, wantListId });
    } else if (row.wantListId !== wantListId) ops.updates.push({ id: row.id, wantListId });
  }

  for (const row of kept.values()) ops.deletes.push(row.id);
  const written = relead(rows, ops);
  return { ...written, moves: movesOf(rows, written) };
}

function relead(rows: readonly PostRow[], ops: RowWrites): RowWrites {
  if (ops.inserts.length === 0 || ops.deletes.length === 0) return ops;
  const doomed = new Set<number>(ops.deletes);
  const candidates = rows.filter((row) => doomed.has(row.id)).toSorted((a, b) => a.id - b.id);
  const inserts: RowWrites["inserts"] = [];
  const updates = [...ops.updates];
  for (const insert of ops.inserts) {
    const holds = (id: number | null) =>
      id !== null && (id === insert.leadListId || id === insert.wantListId);
    const row = candidates.find(
      (entry) => doomed.has(entry.id) && (holds(entry.leadListId) || holds(entry.wantListId)),
    );
    if (!row) {
      inserts.push(insert);
      continue;
    }
    doomed.delete(row.id);
    updates.push({ id: row.id, leadListId: insert.leadListId, wantListId: insert.wantListId });
  }
  return { deletes: ops.deletes.filter((id) => doomed.has(id)), updates, inserts };
}

function movesOf(rows: readonly PostRow[], ops: RowWrites): PostRowOps["moves"] {
  const deleted = new Set<number>(ops.deletes);
  const after = new Map(
    rows.flatMap((row) =>
      deleted.has(row.id)
        ? []
        : [
            [
              row.id,
              { id: row.id, leadListId: row.leadListId, wantListId: row.wantListId },
            ] as const,
          ],
    ),
  );
  for (const update of ops.updates) {
    const row = after.get(update.id)!;
    after.set(update.id, {
      id: row.id,
      leadListId: update.leadListId ?? row.leadListId,
      wantListId: update.wantListId,
    });
  }
  const holder = (listId: number) =>
    [...after.values()].find((row) => row.leadListId === listId || row.wantListId === listId);
  return rows.flatMap((row) => {
    if (after.get(row.id)?.leadListId === row.leadListId) return [];
    const to = holder(row.leadListId);
    return to && to.id !== row.id ? [{ from: row.id, to: to.id }] : [];
  });
}

/** The row of the post a list is in: the lowest row it leads, else the lowest row it is the want list of. */
export function postRowOf(rows: readonly PostRow[], listId: number): PostId | null {
  const lowest = (match: (row: PostRow) => boolean) =>
    rows.reduce<PostId | null>(
      (best, row) => (match(row) && (best === null || row.id < best) ? row.id : best),
      null,
    );
  return lowest((row) => row.leadListId === listId) ?? lowest((row) => row.wantListId === listId);
}

export type PairChange = {
  /** a have or sale list and a want list, in either order */
  pair?: readonly [number, number] | null;
  /** lists that leave their pair, with their partner */
  unpair?: readonly number[];
};

/** Each list's partner by the rows: a lead's want list, a want list's lead. The lowest row id wins. */
export function partnersOf(rows: readonly PostRow[]): Map<number, number> {
  const partners = new Map<number, number>();
  const led = new Set<number>();
  for (const row of rows.toSorted((a, b) => a.id - b.id)) {
    if (led.has(row.leadListId)) continue;
    led.add(row.leadListId);
    if (row.wantListId === null) continue;
    if (partners.has(row.leadListId) || partners.has(row.wantListId)) continue;
    partners.set(row.leadListId, row.wantListId);
    partners.set(row.wantListId, row.leadListId);
  }
  return partners;
}

function unpair(partners: Map<number, number>, id: number) {
  const partner = partners.get(id);
  if (partner === undefined) return;
  partners.delete(id);
  partners.delete(partner);
}

/** The partners after a write: each unpair first, then the pair, which first unpairs both lists. */
export function applyPairing(
  partners: ReadonlyMap<number, number>,
  change: PairChange,
): Map<number, number> {
  const next = new Map(partners);
  for (const id of change.unpair ?? []) unpair(next, id);
  if (change.pair) {
    const [a, b] = change.pair;
    unpair(next, a);
    unpair(next, b);
    next.set(a, b);
    next.set(b, a);
  }
  return next;
}

export type TradeListState = {
  id: number;
  listType: RowList["listType"];
  discoverable: boolean;
  matchHave: boolean;
  matchSale: boolean;
  takesSwaps: boolean;
};

const STATE_KEYS = [
  "leadOnTrade",
  "leadBumpedAt",
  "wantOnTrade",
  "wantBumpedAt",
  "matchHave",
  "matchSale",
  "takesSwaps",
  "openToOffers",
] as const satisfies readonly (keyof PostState)[];

function sameState(a: PostState, b: PostState) {
  return STATE_KEYS.every((key) => a[key] === b[key]);
}

export type SideIntent = {
  listId: number;
  on: boolean;
  matchHave?: boolean;
  matchSale?: boolean;
  takesSwaps?: boolean;
  openToOffers?: boolean;
};

export type PostChange = PairChange & {
  /** the post the write edits or takes off Trade, and the list that leads it after an edit */
  post?: { row: PostId; lead?: number } | null;
  /** the write's post goes into a row of its own, beside any row its lists are in */
  newPost?: boolean;
  sides?: readonly SideIntent[];
  /** a list the write inserted, as its insert returned it */
  created?: TradeListState | null;
  /** lists the write is about to delete; the plan takes them out of the rows itself */
  removed?: readonly number[];
  /**
   * a row the write ends (Delete post): it is deleted with its hides, and its lists that are not
   * `removed` stay off Trade with no partner and no row
   */
  ended?: PostId;
  /**
   * lists the write takes out of their post (Edit post dropping a followed list): off Trade, no
   * partner, and no row of their own, where a lead would otherwise keep one
   */
  freed?: readonly number[];
};

export type ListSummary = { id: number; discoverable: boolean };

export type PostChangeOps = Omit<PostRowOps, "inserts"> & {
  inserts: { leadListId: number; wantListId: number | null; state: PostState }[];
  /** surviving rows whose state differs from the stored one, rows the plan updates included */
  states: { id: PostId; state: PostState }[];
  /** lists whose summary differs from the stored one */
  lists: ListSummary[];
};

export type PostChangePlan = {
  ops: PostChangeOps;
  /** lists still there whose partner the write changed: the ones to `touchList` */
  relinked: number[];
};

const holds = (row: PostRow, listId: number) =>
  row.leadListId === listId || row.wantListId === listId;

/**
 * The rows a write is about, as components of row ids: one for the post it names and the rows of
 * the lists it names (in `post.row` when a list is there, else `postRowOf`), then one per row
 * holding a removed list. A `newPost` names no row. No list may sit in two rows of one component.
 */
export function componentOf(rows: readonly PostRow[], write: PostChange): PostId[][] {
  const removed = new Set(write.removed);
  const named = [
    ...(write.pair ?? []),
    ...(write.unpair ?? []),
    ...(write.sides ?? []).map((side) => side.listId),
  ];
  const byId = new Map(rows.map((row) => [row.id as number, row]));
  const components: PostId[][] = [];

  if (write.post || write.ended !== undefined || named.length > 0) {
    const main = new Set<PostId>();
    if (write.ended !== undefined && byId.has(write.ended)) main.add(write.ended);
    if (!write.newPost) {
      const edited = write.post ? byId.get(write.post.row) : undefined;
      if (edited) main.add(edited.id);
      for (const id of named) {
        const row = edited && holds(edited, id) ? edited.id : postRowOf(rows, id);
        if (row !== null) main.add(row);
      }
    }
    components.push([...main].toSorted((a, b) => a - b));
  }

  const taken = new Set<number>(components.flat());
  for (const row of rows.toSorted((a, b) => a.id - b.id)) {
    if (taken.has(row.id) || ![...removed].some((id) => holds(row, id))) continue;
    taken.add(row.id);
    components.push([row.id]);
  }

  for (const component of components) {
    const seen = new Set<number>();
    for (const id of component) {
      const row = byId.get(id)!;
      for (const listId of [row.leadListId, row.wantListId]) {
        if (listId === null) continue;
        if (seen.has(listId)) throw new Error("a list in two rows of one write");
        seen.add(listId);
      }
    }
  }
  return components;
}

export type StateContext = {
  /** each list as stored, or as its insert returned it */
  lists: ReadonlyMap<number, TradeListState>;
  before: readonly PostRow[];
  intents: ReadonlyMap<number, SideIntent>;
  /** a merge: each row the plan deletes, and the row that survives it. A `from` row that survives is no merge. */
  moves: readonly { from: PostId; to: PostId }[];
  bumpAt: string;
  /** the Want item of a row inserted for a list that leaves no row */
  defaultOpenToOffers: boolean;
};

export function rowStateOf(
  row: { id?: PostId; leadListId: number; wantListId: number | null },
  ctx: StateContext,
): PostState {
  const typeOf = (id: number) => ctx.lists.get(id)!.listType;
  const openOf = (r: { leadListId: number; wantListId: number | null }) =>
    r.wantListId ?? (typeOf(r.leadListId) === "want" ? r.leadListId : null);
  const sideBefore = (id: number) => {
    for (const old of ctx.before) {
      if (old.leadListId === id) {
        return { row: old, on: old.state.leadOnTrade, bumpedAt: old.state.leadBumpedAt };
      }
      if (old.wantListId === id) {
        return { row: old, on: old.state.wantOnTrade, bumpedAt: old.state.wantBumpedAt };
      }
    }
    return null;
  };
  const side = (id: number) => {
    const intent = ctx.intents.get(id);
    const old = sideBefore(id);
    if (!intent)
      return old ? { on: old.on, bumpedAt: old.bumpedAt } : { on: false, bumpedAt: null };
    const bumpedAt = old?.on ? old.bumpedAt : intent.on ? ctx.bumpAt : (old?.bumpedAt ?? null);
    return { on: intent.on, bumpedAt };
  };

  const lead = side(row.leadListId);
  const want = row.wantListId === null ? null : side(row.wantListId);

  const open = openOf(row);
  let matchHave = true;
  let matchSale = true;
  if (open !== null) {
    const intent = ctx.intents.get(open);
    const old = sideBefore(open);
    const list = ctx.lists.get(open)!;
    const fallback =
      intent?.on && !old?.on ? list : old && openOf(old.row) === open ? old.row.state : list;
    matchHave = intent?.matchHave ?? fallback.matchHave;
    matchSale = intent?.matchSale ?? fallback.matchSale;
  }

  let takesSwaps = false;
  if (typeOf(row.leadListId) === "sale") {
    const intent = ctx.intents.get(row.leadListId);
    const old = sideBefore(row.leadListId);
    const list = ctx.lists.get(row.leadListId)!;
    const fallback =
      intent?.on && !old?.on
        ? list
        : old && old.row.leadListId === row.leadListId
          ? old.row.state
          : list;
    takesSwaps = intent?.takesSwaps ?? fallback.takesSwaps;
  }

  const sent = ctx.intents.get(row.leadListId)?.openToOffers;
  const own = row.id === undefined ? undefined : ctx.before.find((old) => old.id === row.id);
  let openToOffers: boolean;
  if (sent !== undefined) {
    openToOffers = sent;
  } else if (own) {
    openToOffers = [own.id, ...ctx.moves.filter((move) => move.to === own.id).map((m) => m.from)]
      .map((id) => ctx.before.find((old) => old.id === id)!.state.openToOffers)
      .every(Boolean);
  } else {
    const left =
      sideBefore(row.leadListId) ?? (row.wantListId === null ? null : sideBefore(row.wantListId));
    openToOffers = left?.row.state.openToOffers ?? ctx.defaultOpenToOffers;
  }

  return {
    leadOnTrade: lead.on,
    leadBumpedAt: lead.bumpedAt,
    wantOnTrade: want?.on ?? false,
    wantBumpedAt: want?.bumpedAt ?? null,
    matchHave,
    matchSale,
    takesSwaps,
    openToOffers,
  };
}

/**
 * One write to a person's posts, planned over the rows it is about (`componentOf`) and nothing
 * else. Every other row is left as it is, state included, so one list can sit in several posts.
 */
export function planPostChange(
  before: {
    lists: readonly TradeListState[];
    rows: readonly PostRow[];
    bumpAt: string;
    defaultOpenToOffers: boolean;
  },
  write: PostChange,
): PostChangePlan {
  const removed = new Set(write.removed);
  const stored = new Map(before.lists.map((list) => [list.id, list]));
  if (write.created) stored.set(write.created.id, write.created);
  const intents = new Map((write.sides ?? []).map((side) => [side.listId, side]));
  const byId = new Map(before.rows.map((row) => [row.id as number, row]));
  const named = [
    ...(write.pair ?? []),
    ...(write.unpair ?? []),
    ...(write.sides ?? []).map((side) => side.listId),
  ];
  const hasMain = Boolean(write.post) || write.ended !== undefined || named.length > 0;

  const ops: PostChangeOps = {
    deletes: [],
    updates: [],
    inserts: [],
    moves: [],
    states: [],
    lists: [],
  };
  const relinked = new Set<number>();
  const touched = new Set<number>(write.created ? [write.created.id] : []);
  const after = new Map<
    number,
    { leadListId: number; wantListId: number | null; state: PostState }
  >(before.rows.map((row) => [row.id, row]));
  const added: { leadListId: number; wantListId: number | null; state: PostState }[] = [];

  for (const [index, ids] of componentOf(before.rows, write).entries()) {
    const main = index === 0 && hasMain;
    const rows = ids.map((id) => byId.get(id)!);
    const sideOn = (id: number) =>
      rows.some(
        (row) =>
          (row.leadListId === id && row.state.leadOnTrade) ||
          (row.wantListId === id && row.state.wantOnTrade),
      );
    const members = new Set(rows.flatMap((row) => [row.leadListId, row.wantListId ?? []].flat()));
    if (main) for (const id of named) members.add(id);
    for (const id of removed) members.delete(id);

    const ended = main ? rows.find((row) => row.id === write.ended) : undefined;
    const freed = new Set(
      [
        ...(ended ? [ended.leadListId, ended.wantListId ?? []].flat() : []),
        ...(main ? (write.freed ?? []) : []),
      ].filter((id) => !removed.has(id)),
    );
    const planRows = ended ? rows.filter((row) => row !== ended) : rows;

    const kept = planRows.flatMap((row) =>
      removed.has(row.leadListId)
        ? []
        : [
            row.wantListId !== null && removed.has(row.wantListId)
              ? { ...row, wantListId: null }
              : row,
          ],
    );
    const was = partnersOf(rows);
    const partners = main ? applyPairing(partnersOf(kept), write) : partnersOf(kept);
    for (const id of freed) unpair(partners, id);

    // by id, the order the identity column numbers a multi-row insert in
    const lists = [...members]
      .toSorted((a, b) => a - b)
      .map((id) => ({
        id,
        listType: stored.get(id)!.listType,
        discoverable: freed.has(id) ? false : (intents.get(id)?.on ?? sideOn(id)),
        linkedListId: partners.get(id) ?? null,
      }));
    const live = new Set([...members].filter((id) => !freed.has(id) && sideOn(id)));
    const planned = planPostRows(planRows, lists, live, main ? write.post : null, freed);
    if (ended) planned.deletes.push(ended.id);

    const ctx: StateContext = {
      lists: stored,
      before: rows,
      intents,
      moves: planned.moves.filter((move) => planned.deletes.includes(move.from)),
      bumpAt: before.bumpAt,
      defaultOpenToOffers: before.defaultOpenToOffers,
    };
    const gone = new Set<number>(planned.deletes);
    const updates = new Map(planned.updates.map((update) => [update.id as number, update]));
    for (const row of rows) {
      if (gone.has(row.id)) {
        after.delete(row.id);
        continue;
      }
      const update = updates.get(row.id);
      const slots = {
        leadListId: update?.leadListId ?? row.leadListId,
        wantListId: update ? update.wantListId : row.wantListId,
      };
      const state = rowStateOf({ id: row.id, ...slots }, ctx);
      after.set(row.id, { ...slots, state });
      if (!sameState(state, row.state)) ops.states.push({ id: row.id, state });
    }
    for (const { leadListId, wantListId } of planned.inserts) {
      const insert = { leadListId, wantListId, state: rowStateOf({ leadListId, wantListId }, ctx) };
      ops.inserts.push(insert);
      added.push(insert);
    }
    ops.deletes.push(...planned.deletes);
    ops.updates.push(...planned.updates);
    ops.moves.push(...planned.moves);
    for (const list of lists) {
      touched.add(list.id);
      if (was.get(list.id) !== partners.get(list.id)) relinked.add(list.id);
    }
  }

  const on = new Set<number>();
  for (const row of [...after.values(), ...added]) {
    if (row.state.leadOnTrade) on.add(row.leadListId);
    if (row.wantListId !== null && row.state.wantOnTrade) on.add(row.wantListId);
  }
  for (const id of touched) {
    if (removed.has(id)) continue;
    const discoverable = on.has(id);
    if (discoverable !== stored.get(id)!.discoverable) ops.lists.push({ id, discoverable });
  }

  return { ops, relinked: [...relinked] };
}
