import { expect, test } from "bun:test";

import { canBeOnTrade } from "../schemas/list";
import { type OpenToFlags, resolveOpenTo } from "../schemas/open-to";
import {
  groupPosts,
  membersOf,
  type PlanList,
  planPost,
  type PostChoice,
  postHolding,
  postsOf,
} from "../schemas/trade-post";
import { pairRefusal } from "./list-pair";
import {
  partnersOf,
  type PostId,
  type PostRow,
  type PostRowOps,
  type PostState,
  type PostChange,
  type PostChangeOps,
  planPostChange,
  postRowOf,
  type SideIntent,
  type RowList,
  type TradeListState,
} from "./trade-post-rows";

type ModelList = {
  id: number;
  userId: string;
  slug: string;
  name: string;
  listType: "have" | "sale" | "want";
  isProfileBind: boolean;
  discoverable: boolean;
  linkedListId: number | null;
  matchSale: boolean;
  matchHave: boolean;
  takesSwaps: boolean;
  bumpedAt: string | null;
};
type ModelRow = Omit<PostRow, "state"> & { userId: string; state?: PostState };
const slots = (rows: ModelRow[]) => rows as PostRow[];
type World = { lists: ModelList[]; rows: ModelRow[]; nextRow: number };

type Write =
  | { kind: "post"; userId: string; choice: PostChoice }
  | { kind: "down"; userId: string; slug: string }
  | {
      kind: "create";
      userId: string;
      id: number;
      listType: ModelList["listType"];
      isProfileBind: boolean;
      discoverable: boolean;
      openTo: OpenToFlags;
      linkedListId: number | null;
    }
  | { kind: "delete"; userId: string; id: number }
  | { kind: "account"; userId: string }
  | { kind: "bump"; userId: string };

type Outcome = { refusal: string | null; touched: number[] };

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const USERS = ["a", "b"];
const RULE_USER = "b";
const TYPES = ["have", "sale", "want"] as const;
const KINDS = ["swap", "sell", "buy"] as const;

const ownOf = (world: World, userId: string) =>
  world.lists.filter((list) => list.userId === userId).toSorted((a, b) => a.id - b.id);
const rowsOf = (world: World, userId: string) => world.rows.filter((row) => row.userId === userId);
const stateOf = ({
  id,
  listType,
  discoverable,
  matchHave,
  matchSale,
  takesSwaps,
}: ModelList): TradeListState => ({
  id,
  listType,
  discoverable,
  matchHave,
  matchSale,
  takesSwaps,
});

let clock = "";

const stepTime = (seed: number, step: number) =>
  new Date(Date.UTC(2026, 0, 1) + (seed * 100 + step) * 60_000)
    .toISOString()
    .replace("T", " ")
    .replace(".000Z", "+00");

function turnOn(list: ModelList) {
  if (!list.discoverable) list.bumpedAt = clock;
  list.discoverable = true;
}
const done = (touched: Iterable<number>): Outcome => ({
  refusal: null,
  touched: [...new Set(touched)].toSorted((a, b) => a - b),
});
const refused = (refusal: string): Outcome => ({ refusal, touched: [] });

let releads = 0;
let editLead = 0;
const moveKinds = { D1: 0, D2: 0, D3: 0, takeover: 0 };

type Slots = { id: number; leadListId: number; wantListId: number | null };

function checkMoves(before: Slots[], after: Slots[], ops: PostRowOps, at: string) {
  const old = new Map(before.map((row) => [row.id, row]));
  const now = new Map(after.map((row) => [row.id, row]));
  const deleted = new Set<number>(ops.deletes);
  const froms = ops.moves.map((move) => move.from as number);
  const tos = new Set(ops.moves.map((move) => move.to as number));
  expect(new Set(froms).size, `${at}: a from twice`).toBe(froms.length);
  for (const move of ops.moves) {
    const from = old.get(move.from)!;
    const to = now.get(move.to);
    expect(to && old.has(move.to), `${at}: move to ${move.to} that does not survive`).toBe(true);
    expect(tos.has(move.from), `${at}: ${move.from} is both a from and a to`).toBe(false);
    expect(
      [to!.leadListId, to!.wantListId],
      `${at}: ${move.to} lacks ${move.from}'s lead`,
    ).toContain(from.leadListId);
    const target = old.get(move.to)!;
    if (!deleted.has(move.from)) moveKinds.takeover++;
    else if (target.leadListId !== to!.leadListId) moveKinds.D2++;
    else if (target.leadListId === from.leadListId) moveKinds.D1++;
    else moveKinds.D3++;
  }

  const hides = new Map(before.map((row) => [row.id, new Set([row.id])]));
  for (const move of ops.moves) {
    const moved = hides.get(move.from) ?? new Set<number>();
    hides.set(move.to, new Set([...(hides.get(move.to) ?? []), ...moved]));
  }
  for (const move of ops.moves) hides.delete(move.from);
  for (const id of hides.keys()) if (!now.has(id)) hides.delete(id);
  const on = (id: number) => [...hides].find(([, origins]) => origins.has(id))?.[0];

  const survivors = after.filter((row) => old.has(row.id));
  for (const row of before) {
    const holder = survivors.find(
      (entry) => entry.leadListId === row.leadListId || entry.wantListId === row.leadListId,
    );
    if (holder) {
      expect(on(row.id), `${at}: row ${row.id}'s hide is not with its lead`).toBe(holder.id);
    } else if (now.has(row.id)) {
      expect(on(row.id), `${at}: re-led row ${row.id} lost its hide`).toBe(row.id);
    } else {
      expect(on(row.id), `${at}: row ${row.id} ended but its hide lives on`).toBeUndefined();
    }
  }
}

function applyOps(world: World, userId: string, ops: PostRowOps | PostChangeOps) {
  const gone = new Set<number>(ops.deletes);
  for (const row of world.rows.filter((entry) => gone.has(entry.id))) {
    for (const insert of ops.inserts) {
      const shared = [row.leadListId, row.wantListId].some(
        (id) => id !== null && (id === insert.leadListId || id === insert.wantListId),
      );
      expect(shared, `row ${row.id} deleted and re-created for list ${insert.leadListId}`).toBe(
        false,
      );
    }
  }
  releads += ops.updates.filter((update) => update.leadListId !== undefined).length;
  const updates = new Map(ops.updates.map((update) => [update.id as number, update]));
  world.rows = world.rows.filter((row) => !gone.has(row.id));
  for (const row of world.rows) {
    const update = updates.get(row.id);
    if (!update) continue;
    row.wantListId = update.wantListId;
    if (update.leadListId !== undefined) row.leadListId = update.leadListId;
  }
  for (const insert of ops.inserts) {
    world.rows.push({ id: world.nextRow++ as PostId, userId, ...insert });
  }
  if (!("states" in ops)) return;
  const states = new Map(ops.states.map((entry) => [entry.id as number, entry.state]));
  for (const row of world.rows) {
    const state = states.get(row.id);
    if (state) row.state = state;
  }
  const summaries = new Map(ops.lists.map((entry) => [entry.id, entry]));
  for (const list of world.lists) {
    const summary = summaries.get(list.id);
    if (!summary) continue;
    list.discoverable = summary.discoverable;
  }
}

function deleteLists(world: World, gone: Set<number>) {
  world.lists = world.lists.filter((list) => !gone.has(list.id));
  for (const list of world.lists) {
    if (list.linkedListId !== null && gone.has(list.linkedListId)) list.linkedListId = null;
  }
  world.rows = world.rows.filter((row) => !gone.has(row.leadListId));
  for (const row of world.rows) {
    if (row.wantListId !== null && gone.has(row.wantListId)) row.wantListId = null;
  }
}

function insertList(world: World, write: Write & { kind: "create" }, linkedListId: number | null) {
  const created: ModelList = {
    id: write.id,
    userId: write.userId,
    slug: `l${write.id}`,
    name: `l${write.id}`,
    listType: write.listType,
    isProfileBind: write.isProfileBind,
    discoverable: write.discoverable && canBeOnTrade(write.listType, write.isProfileBind),
    linkedListId,
    ...resolveOpenTo(write.listType, write.openTo),
    takesSwaps: false,
    bumpedAt: null,
  };
  if (created.discoverable) created.bumpedAt = clock;
  world.lists.push(created);
  return created;
}

function linkRefusal(own: PlanList[], write: Write & { kind: "create" }) {
  if (write.linkedListId === null) return null;
  const target = own.find((list) => list.id === write.linkedListId);
  if (!target) return "list_linked_not_found";
  return pairRefusal(
    write.listType,
    { openTo: resolveOpenTo(write.listType, write.openTo), takesSwaps: false },
    target,
  );
}

type SavePlan = Extract<ReturnType<typeof planPost>, { ok: true }>;

function tradeWrites(world: World, plan: SavePlan, rowsWorld = false) {
  const byId = new Map(world.lists.map((list) => [list.id, list]));
  for (const { id, flags } of plan.on) {
    const list = byId.get(id)!;
    if (!rowsWorld) turnOn(list);
    Object.assign(list, flags);
  }
  if (plan.saleSwaps) byId.get(plan.saleSwaps.id)!.takesSwaps = plan.saleSwaps.takesSwaps;
  if (!rowsWorld) for (const id of plan.off) byId.get(id)!.discoverable = false;
  return [
    ...plan.on.map((on) => on.id),
    ...(plan.saleSwaps ? [plan.saleSwaps.id] : []),
    ...plan.off,
  ];
}

function sentOpenToOffers(write: unknown): boolean | undefined {
  let hash = 0;
  for (const char of clock + JSON.stringify(write))
    hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0;
  return hash % 8 === 0 ? hash % 16 === 0 : undefined;
}

function saveIntents(plan: SavePlan, open?: boolean): SideIntent[] {
  return [
    ...plan.on.map(({ id, flags }) => ({
      listId: id,
      on: true,
      ...flags,
      ...(plan.saleSwaps?.id === id ? { takesSwaps: plan.saleSwaps.takesSwaps } : {}),
      ...(plan.lead === id && open !== undefined ? { openToOffers: open } : {}),
    })),
    ...plan.off.map((id) => ({ listId: id, on: false })),
  ];
}

type RowWrites = Omit<PostRowOps, "moves">;

function frozenPlanPostRows(
  rows: readonly PostRow[],
  lists: readonly RowList[],
  live?: ReadonlySet<number>,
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

  for (const list of lists) {
    const row = kept.get(list.id);
    const wantListId = wantOf.get(list.id) ?? null;
    const leads =
      list.listType === "want"
        ? !taken.has(list.id) && (list.discoverable || row !== undefined)
        : wantListId !== null || list.discoverable || row !== undefined;
    if (!leads) continue;
    kept.delete(list.id);
    const wantRow = wantListId === null ? undefined : kept.get(wantListId);
    if (row && wantRow && live?.has(wantListId!) && !live.has(list.id)) {
      kept.delete(wantListId!);
      ops.deletes.push(row.id);
      ops.updates.push({ id: wantRow.id, leadListId: list.id, wantListId });
      continue;
    }
    if (!row) ops.inserts.push({ leadListId: list.id, wantListId });
    else if (row.wantListId !== wantListId) ops.updates.push({ id: row.id, wantListId });
  }

  for (const row of kept.values()) ops.deletes.push(row.id);
  const written = frozenRelead(rows, ops);
  return { ...written, moves: frozenMovesOf(rows, written) };
}

function frozenRelead(rows: readonly PostRow[], ops: RowWrites): RowWrites {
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

function frozenMovesOf(rows: readonly PostRow[], ops: RowWrites): PostRowOps["moves"] {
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

function legacySync(world: World, userId: string) {
  applyOps(world, userId, frozenPlanPostRows(slots(rowsOf(world, userId)), ownOf(world, userId)));
}

function legacy(world: World, write: Write): Outcome {
  const { userId } = write;
  const own = ownOf(world, userId);
  const mine = (list: ModelList) => list.userId === userId;

  if (write.kind === "post") {
    const plan = planPost(own, write.choice);
    if (!plan.ok) return refused(`${plan.reason}:${plan.slug ?? ""}:${plan.partner ?? ""}`);
    const touched: number[] = [];
    for (const list of world.lists.filter(mine)) {
      const named = plan.unlink.includes(list.id);
      if (named || (list.linkedListId !== null && plan.unlink.includes(list.linkedListId))) {
        list.linkedListId = null;
        touched.push(list.id);
      }
    }
    if (plan.link) {
      const [offerId, wantId] = plan.link;
      for (const list of world.lists.filter(mine)) {
        if (list.linkedListId === null || plan.link.includes(list.id)) continue;
        if (plan.link.includes(list.linkedListId)) {
          list.linkedListId = null;
          touched.push(list.id);
        }
      }
      world.lists.find((list) => list.id === offerId)!.linkedListId = wantId;
      world.lists.find((list) => list.id === wantId)!.linkedListId = offerId;
      touched.push(offerId, wantId);
    }
    touched.push(...tradeWrites(world, plan));
    legacySync(world, userId);
    return done(touched);
  }

  if (write.kind === "down") {
    const list = own.find((entry) => entry.slug === write.slug);
    const post = list ? postHolding(postsOf(own), list.id) : null;
    if (!post) return refused("not_found");
    const ids = membersOf(post).map((member) => member.id);
    for (const member of world.lists) if (ids.includes(member.id)) member.discoverable = false;
    legacySync(world, userId);
    return done(ids);
  }

  if (write.kind === "create") {
    const refusal = linkRefusal(own, write);
    if (refusal) return refused(refusal);
    const created = insertList(world, write, write.linkedListId);
    const changed = [created.id];
    if (write.linkedListId !== null) {
      for (const list of world.lists) {
        if (list.linkedListId === write.linkedListId && list.id !== created.id) {
          list.linkedListId = null;
          changed.push(list.id);
        }
      }
      const target = world.lists.find((list) => list.id === write.linkedListId)!;
      target.linkedListId = created.id;
      changed.push(target.id);
      if (created.discoverable && canBeOnTrade(target.listType, target.isProfileBind)) {
        turnOn(target);
      }
    }
    legacySync(world, userId);
    return done(changed);
  }

  if (write.kind === "delete") {
    const partners = world.lists.filter((list) => list.linkedListId === write.id);
    deleteLists(world, new Set([write.id]));
    legacySync(world, userId);
    return done(partners.map((list) => list.id));
  }

  if (write.kind === "bump") {
    bumpLists(world, userId);
    return done([]);
  }

  deleteLists(world, new Set(own.map((list) => list.id)));
  return done([]);
}

function bumpLists(world: World, userId: string) {
  const bumped = new Set<number>();
  for (const list of world.lists) {
    if (list.userId !== userId || !list.discoverable) continue;
    list.bumpedAt = clock;
    bumped.add(list.id);
  }
  return bumped;
}

function partnerByRows(rows: ModelRow[], id: number) {
  const byId = rows.toSorted((a, b) => a.id - b.id);
  return (
    byId.find((row) => row.leadListId === id)?.wantListId ??
    byId.find((row) => row.wantListId === id)?.leadListId ??
    null
  );
}

function locked(world: World, userId: string) {
  const rows = structuredClone(rowsOf(world, userId));
  const partners = partnersOf(slots(rows));
  const lists: PlanList[] = [];
  for (const list of ownOf(world, userId)) {
    lists.push(Object.assign({}, list, { linkedListId: partners.get(list.id) ?? null }));
  }
  return {
    lists,
    current: {
      lists: ownOf(world, userId).map(stateOf),
      rows: slots(rows),
      bumpAt: clock,
      defaultOpenToOffers: userId !== RULE_USER,
    },
  };
}

function checkOpenToOffers(
  current: ReturnType<typeof locked>["current"],
  after: ModelRow[],
  write: PostChange,
  at: string,
) {
  const before = new Map(current.rows.map((row) => [row.id as number, row]));
  const inWrite = new Set<number>(writeComponents(current.rows, write).flat());
  for (const row of after) {
    const old = before.get(row.id);
    const sent = write.sides?.find((side) => side.listId === row.leadListId)?.openToOffers;
    const note = `${at}: row ${row.id} openToOffers`;
    if (old && !inWrite.has(row.id)) {
      expect(row.state!.openToOffers, `${note} outside the write`).toBe(old.state.openToOffers);
    } else if (sent !== undefined) {
      expect(row.state!.openToOffers, `${note} sent`).toBe(sent);
    } else if (old) {
      const merged = current.rows.filter(
        (entry) =>
          !after.some((other) => other.id === entry.id) &&
          (row.leadListId === entry.leadListId || row.wantListId === entry.leadListId),
      );
      expect(row.state!.openToOffers, `${note} kept`).toBe(
        [old, ...merged].every((entry) => entry.state.openToOffers),
      );
    } else {
      const left = (id: number | null) =>
        id === null
          ? undefined
          : current.rows.find((entry) => {
              if (!inWrite.has(entry.id)) return false;
              const kept = after.find((other) => other.id === entry.id);
              const held = (r: { leadListId: number; wantListId: number | null }) =>
                r.leadListId === id || r.wantListId === id;
              return held(entry) && !(kept && held(kept));
            });
      const source = left(row.leadListId) ?? left(row.wantListId);
      expect(row.state!.openToOffers, `${note} inserted`).toBe(
        source ? source.state.openToOffers : current.defaultOpenToOffers,
      );
    }
  }
}

function writePosts(
  world: World,
  userId: string,
  current: ReturnType<typeof locked>["current"],
  write: PostChange,
) {
  const components = shared ? writeComponents(current.rows, write) : null;
  if (components?.some(holdsTwice(current.rows))) throw new TwiceInOneWrite();
  const plan = planPostChange(current, write);
  const slots = (rows: ModelRow[]) =>
    rows.map(({ id, leadListId, wantListId }) => ({ id: id as number, leadListId, wantListId }));
  const rowsBefore = structuredClone(rowsOf(world, userId));
  applyOps(world, userId, plan.ops);
  const at = `${userId} ${JSON.stringify(write)}`;
  checkOpenToOffers(current, rowsOf(world, userId), write, at);
  if (components) checkShared(rowsBefore, rowsOf(world, userId), components, write, plan.ops, at);
  else checkMoves(slots(rowsBefore), slots(rowsOf(world, userId)), plan.ops, at);
  for (const list of world.lists.filter((entry) => entry.userId === userId)) {
    list.linkedListId = partnerByRows(world.rows, list.id);
  }
  return plan.relinked;
}

function byRows(world: World, write: Write): Outcome {
  const { userId } = write;
  const { lists: own, current } = locked(world, userId);

  if (write.kind === "post") {
    const plan = planPost(own, write.choice);
    if (!plan.ok) return refused(`${plan.reason}:${plan.slug ?? ""}:${plan.partner ?? ""}`);
    const touched = tradeWrites(world, plan, true);
    const row = plan.replaced === null ? null : postRowOf(current.rows, plan.replaced);
    const post = row === null ? null : { row, lead: plan.lead };
    const relinked = writePosts(world, userId, current, {
      pair: plan.link,
      unpair: plan.unlink,
      post,
      sides: saveIntents(plan, sentOpenToOffers(write)),
    });
    if (post && !shared) {
      const edited = world.rows.find((entry) => entry.id === post.row);
      expect(edited?.leadListId, `edited row ${post.row} after ${JSON.stringify(write)}`).toBe(
        post.lead,
      );
      if (current.rows.find((entry) => entry.id === post.row)!.leadListId !== post.lead) editLead++;
    }
    return done([...touched, ...relinked]);
  }

  if (write.kind === "down") {
    const list = own.find((entry) => entry.slug === write.slug);
    const post = list ? postHolding(postsOf(own), list.id) : null;
    if (!post) return refused("not_found");
    const ids = membersOf(post).map((member) => member.id);
    const row = postRowOf(current.rows, post.anchor.id);
    const relinked = writePosts(world, userId, current, {
      post: row === null ? null : { row },
      sides: ids.map((id) => ({ listId: id, on: false })),
    });
    return done([...ids, ...relinked]);
  }

  if (write.kind === "create") {
    const refusal = linkRefusal(own, write);
    if (refusal) return refused(refusal);
    const created = insertList(world, write, null);
    const sides: SideIntent[] = created.discoverable ? [{ listId: created.id, on: true }] : [];
    if (write.linkedListId !== null) {
      const target = world.lists.find((list) => list.id === write.linkedListId)!;
      if (created.discoverable && canBeOnTrade(target.listType, target.isProfileBind)) {
        sides.push({ listId: target.id, on: true });
      }
    }
    const relinked = writePosts(world, userId, current, {
      pair: write.linkedListId === null ? null : [created.id, write.linkedListId],
      created: stateOf(created),
      sides,
    });
    return done([created.id, ...relinked]);
  }

  if (write.kind === "delete") {
    const relinked = writePosts(world, userId, current, { removed: [write.id] });
    const rowsBefore = structuredClone(world.rows);
    deleteLists(world, new Set([write.id]));
    expect(world.rows, "the foreign keys changed a row the plan left").toEqual(rowsBefore);
    return done(relinked);
  }

  if (write.kind === "bump") {
    for (const row of rowsOf(world, userId)) {
      if (row.state!.leadOnTrade) row.state!.leadBumpedAt = clock;
      if (row.state!.wantOnTrade) row.state!.wantBumpedAt = clock;
    }
    return done([]);
  }

  deleteLists(world, new Set(own.map((list) => list.id)));
  return done([]);
}

type Counts = Record<
  | "post"
  | "takeDown"
  | "pair"
  | "unpair"
  | "swapWant"
  | "deleteLead"
  | "deleteWant"
  | "createOnTrade"
  | "createLinked"
  | "createLinkedToPaired"
  | "account"
  | "bump",
  number
>;

function pickWrite(world: World, rand: () => number, nextList: () => number): Write {
  const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)]!;
  const userId = pick(USERS);
  const own = ownOf(world, userId);
  const roll = rand();

  if (own.length === 0 || roll < 0.22) {
    const listType = pick(TYPES);
    const sides = own.filter((list) => (listType === "want") !== (list.listType === "want"));
    const taken = sides.filter((list) => list.linkedListId !== null);
    const target =
      listType === "sale" || rand() < 0.45
        ? null
        : pick([...sides, ...taken, ...taken, ...own, null]);
    return {
      kind: "create",
      userId,
      id: nextList(),
      listType,
      isProfileBind: listType !== "want" && rand() < 0.85,
      discoverable: rand() < 0.3,
      openTo: pick([
        { matchSale: true, matchHave: true },
        { matchSale: false, matchHave: true },
        { matchSale: true, matchHave: false },
      ]),
      linkedListId: target?.id ?? null,
    };
  }
  if (roll < 0.32) return { kind: "down", userId, slug: pick(own).slug };
  if (roll < 0.46) return { kind: "delete", userId, id: pick(own).id };
  if (roll < 0.47) return { kind: "account", userId };
  if (roll < 0.5) return { kind: "bump", userId };

  const haves = own.filter((list) => list.listType === "have" && list.isProfileBind);
  if (roll < 0.67 && haves.length > 0) {
    const have = pick(haves);
    const others = own.filter((list) => list.listType === "want" && list.id !== have.linkedListId);
    const free = others.filter((list) => !list.discoverable);
    const want = free.length > 0 ? pick(free) : others.length > 0 ? pick(others) : null;
    if (want) {
      return {
        kind: "post",
        userId,
        choice: {
          kind: "swap",
          have: have.slug,
          want: want.slug,
          alsoPay: rand() < 0.5,
          unpair: rand() < 0.9,
          replaces: have.discoverable ? have.slug : want.discoverable ? want.slug : null,
        },
      };
    }
  }

  const kind = pick(KINDS);
  const slugOf = (type: ModelList["listType"], chance: number) => {
    if (rand() > chance) return null;
    const typed = own.filter((list) => list.listType === type);
    return (rand() < 0.05 ? pick(own) : typed.length > 0 ? pick(typed) : null)?.slug ?? null;
  };
  const onTrade = own.filter((list) => list.discoverable);
  return {
    kind: "post",
    userId,
    choice: {
      kind,
      have: slugOf("have", kind === "swap" ? 0.8 : 0.05),
      want: slugOf("want", kind === "sell" ? 0.5 : 0.8),
      sale: slugOf("sale", kind === "sell" ? 0.9 : 0.05),
      alsoPay: rand() < 0.5,
      alsoSwap: rand() < 0.6,
      unpair: rand() < 0.6,
      replaces: onTrade.length > 0 && rand() < 0.5 ? pick(onTrade).slug : null,
    },
  };
}

function count(counts: Counts, before: ModelList[], write: Write) {
  const byId = new Map(before.map((list) => [list.id, list]));
  if (write.kind === "post") {
    const plan = planPost(
      before.filter((list) => list.userId === write.userId),
      write.choice,
    );
    if (!plan.ok) return;
    counts.post++;
    if (plan.unlink.length > 0) counts.unpair++;
    if (plan.link) {
      const was = byId.get(plan.link[0])!.linkedListId;
      if (was === null) counts.pair++;
      else if (was !== plan.link[1]) counts.swapWant++;
    }
  } else if (write.kind === "down") counts.takeDown++;
  else if (write.kind === "create") {
    if (write.discoverable && canBeOnTrade(write.listType, write.isProfileBind)) {
      counts.createOnTrade++;
    }
    if (write.linkedListId !== null) {
      counts.createLinked++;
      if (byId.get(write.linkedListId)!.linkedListId !== null) counts.createLinkedToPaired++;
    }
  } else if (write.kind === "delete") {
    const list = byId.get(write.id)!;
    if (list.linkedListId !== null)
      counts[list.listType === "want" ? "deleteWant" : "deleteLead"]++;
  } else if (write.kind === "bump") {
    if (before.some((list) => list.userId === write.userId && list.discoverable)) counts.bump++;
  } else counts.account++;
}

const key = (anchor: number, want: number | null) => `${anchor}+${want ?? "-"}`;

function linkPosts(world: World) {
  return groupPosts(world.lists.filter((list) => list.discoverable))
    .map((post) =>
      key(post.anchor.id, post.want && post.want !== post.anchor ? post.want.id : null),
    )
    .toSorted();
}

function rowPosts(world: World) {
  const onTrade = new Set(world.lists.filter((list) => list.discoverable).map((list) => list.id));
  return world.rows
    .flatMap((row) => {
      const lead = onTrade.has(row.leadListId);
      const want = row.wantListId !== null && onTrade.has(row.wantListId);
      if (lead) return [key(row.leadListId, want ? row.wantListId : null)];
      return want ? [key(row.wantListId!, null)] : [];
    })
    .toSorted();
}

function check(world: World, at: string) {
  expect(rowPosts(world), at).toEqual(linkPosts(world));
  const owner = new Map(world.lists.map((list) => [list.id, list.userId]));
  const seen = new Set<number>();
  for (const row of world.rows) {
    for (const id of [row.leadListId, row.wantListId]) {
      if (id === null) continue;
      expect(seen.has(id), `${at}: list ${id} in two rows`).toBe(false);
      seen.add(id);
      expect(owner.get(id), `${at}: row ${row.id} owner`).toBe(row.userId);
    }
  }
}

function checkStates(world: World, legacyWorld: World, at: string) {
  const byId = new Map(world.lists.map((list) => [list.id, list]));
  const legacyBump = new Map(legacyWorld.lists.map((list) => [list.id, list.bumpedAt]));
  for (const row of world.rows) {
    const lead = byId.get(row.leadListId)!;
    const want = row.wantListId === null ? undefined : byId.get(row.wantListId)!;
    const open = want ?? (lead.listType === "want" ? lead : undefined);
    const bumpOf = (list: ModelList, side: string | null) =>
      list.discoverable || side !== null ? (legacyBump.get(list.id) ?? null) : null;
    expect(row.state, `${at}: row ${row.id} state`).toEqual({
      leadOnTrade: lead.discoverable,
      leadBumpedAt: bumpOf(lead, row.state!.leadBumpedAt),
      wantOnTrade: want ? want.discoverable : false,
      wantBumpedAt: want ? bumpOf(want, row.state!.wantBumpedAt) : null,
      matchHave: open ? open.matchHave : true,
      matchSale: open ? open.matchSale : true,
      takesSwaps: lead.listType === "sale" ? lead.takesSwaps : false,
      openToOffers: row.state!.openToOffers,
    });
  }
}

const sorted = (world: World) => ({
  lists: world.lists.map(({ bumpedAt: _, ...list }) => list).toSorted((a, b) => a.id - b.id),
  rows: world.rows
    .map(({ userId, leadListId, wantListId }) => ({ userId, leadListId, wantListId }))
    .toSorted((a, b) => a.leadListId - b.leadListId),
});

function differential(seed: number, counts: Counts) {
  const rand = mulberry32(seed);
  const link: World = { lists: [], rows: [], nextRow: 1_000_000 };
  const rows: World = { lists: [], rows: [], nextRow: 1_000_000 };
  let lastList = 0;
  for (let i = 0; i < 40; i++) {
    const at = `seed ${seed} step ${i}`;
    clock = stepTime(seed, i);
    const before = structuredClone(link.lists);
    const write = pickWrite(link, rand, () => ++lastList);
    const was = legacy(link, write);
    const now = byRows(rows, write);
    expect(now, `${at}: ${JSON.stringify(write)}`).toEqual(was);
    if (was.refusal === null) count(counts, before, write);

    expect(sorted(rows), at).toEqual(sorted(link));
    check(rows, at);
    checkStates(rows, link, at);
    checkRollbackFloor(rows, at);
  }
}

function checkRollbackFloor(world: World, at: string) {
  for (const userId of USERS) {
    const own: RowList[] = ownOf(world, userId).map(({ id, listType, discoverable }) => ({
      id,
      listType,
      discoverable,
      linkedListId: partnerByRows(world.rows, id),
    }));
    const { deletes, updates, inserts } = frozenPlanPostRows(slots(rowsOf(world, userId)), own);
    expect(
      { deletes, updates, inserts },
      `${at}: the previous build would write ${userId}'s rows`,
    ).toEqual({
      deletes: [],
      updates: [],
      inserts: [],
    });
  }
}

let shared = false;

const sharedCounts = { share: 0, dropRow: 0, downRow: 0, deleteShared: 0, mergeShared: 0 };
let merged = false;

class TwiceInOneWrite extends Error {}

function writeComponents(rows: readonly PostRow[], write: PostChange): number[][] {
  const named = [
    ...(write.pair ?? []),
    ...(write.unpair ?? []),
    ...(write.sides ?? []).map((side) => side.listId),
  ];
  const byId = rows.toSorted((a, b) => a.id - b.id);
  const components: number[][] = [];
  if (write.post || named.length > 0) {
    const main = new Set<number>();
    if (!write.newPost) {
      const edited = write.post ? rows.find((row) => row.id === write.post!.row) : undefined;
      if (edited) main.add(edited.id);
      for (const id of named) {
        const row =
          edited && (edited.leadListId === id || edited.wantListId === id)
            ? edited
            : (byId.find((entry) => entry.leadListId === id) ??
              byId.find((entry) => entry.wantListId === id));
        if (row) main.add(row.id);
      }
    }
    components.push([...main]);
  }
  const taken = new Set(components.flat());
  for (const row of byId) {
    const holdsRemoved = (write.removed ?? []).some(
      (id) => row.leadListId === id || row.wantListId === id,
    );
    if (holdsRemoved && !taken.has(row.id)) components.push([row.id]);
  }
  return components;
}

const holdsTwice = (rows: readonly PostRow[]) => (component: number[]) => {
  const lists = component.flatMap((id) => {
    const row = rows.find((entry) => entry.id === id)!;
    return row.wantListId === null ? [row.leadListId] : [row.leadListId, row.wantListId];
  });
  return new Set(lists).size !== lists.length;
};

function checkShared(
  before: ModelRow[],
  after: ModelRow[],
  components: number[][],
  write: PostChange,
  ops: PostChangeOps,
  at: string,
) {
  const inWrite = new Set<number>(components.flat());
  const now = new Map(after.map((row) => [row.id as number, row]));
  const deleted = new Set<number>(ops.deletes);

  for (const row of before) {
    if (inWrite.has(row.id)) continue;
    expect(now.get(row.id), `${at}: row ${row.id} is outside the write`).toEqual(row);
  }

  const named = new Set([
    ...(write.unpair ?? []),
    ...(write.pair ?? []),
    ...(write.removed ?? []),
    ...(write.sides ?? []).flatMap((side) => (side.on ? [] : [side.listId])),
  ]);
  for (const row of before) {
    const kept = now.get(row.id);
    for (const id of [row.leadListId, row.wantListId]) {
      if (id === null || (kept && (kept.leadListId === id || kept.wantListId === id))) continue;
      const mate = id === row.leadListId ? row.wantListId : row.leadListId;
      const edited = write.post ? now.get(write.post.row) : undefined;
      const handedIn =
        row.leadListId === write.post?.lead &&
        row.id !== write.post.row &&
        edited !== undefined &&
        (edited.leadListId === id || edited.wantListId === id);
      expect(
        named.has(id) || (mate !== null && named.has(mate)) || handedIn,
        `${at}: list ${id} left row ${row.id}`,
      ).toBe(true);
    }
  }

  const froms = ops.moves.map((move) => move.from as number);
  const tos = new Set(ops.moves.map((move) => move.to as number));
  expect(new Set(froms).size, `${at}: a from twice`).toBe(froms.length);
  const old = new Set(before.map((row) => row.id as number));
  for (const move of ops.moves) {
    expect(old.has(move.to) && now.has(move.to), `${at}: move to ${move.to}`).toBe(true);
    expect(tos.has(move.from), `${at}: ${move.from} is both a from and a to`).toBe(false);
  }

  const hides = new Map(before.map((row) => [row.id as number, new Set([row.id as number])]));
  for (const move of ops.moves) {
    hides.set(move.to, new Set([...hides.get(move.to)!, ...hides.get(move.from)!]));
  }
  for (const move of ops.moves) hides.delete(move.from);
  for (const id of hides.keys()) if (!now.has(id)) hides.delete(id);
  for (const row of before) {
    if (deleted.has(row.id) || froms.includes(row.id)) continue;
    expect(hides.get(row.id)?.has(row.id), `${at}: row ${row.id} lost its hide`).toBe(true);
  }
  expect(
    [...hides.keys()].every((id) => now.has(id)),
    `${at}: a hide on a deleted row`,
  ).toBe(true);

  const rowsAfter = [...now.values()];
  const elsewhere = (row: ModelRow, id: number | null) =>
    id !== null &&
    rowsAfter.some(
      (other) => other.id !== row.id && (other.leadListId === id || other.wantListId === id),
    );
  if (
    ops.moves.some((move) => {
      const to = now.get(move.to)!;
      return (
        deleted.has(move.from) && (elsewhere(to, to.leadListId) || elsewhere(to, to.wantListId))
      );
    })
  ) {
    merged = true;
  }
}

function checkWorld(world: World, at: string) {
  const byId = new Map(world.lists.map((list) => [list.id, list]));
  const sides = new Map<number, boolean[]>();
  for (const row of world.rows) {
    const lead = byId.get(row.leadListId)!;
    expect(lead.userId, `${at}: row ${row.id} lead owner`).toBe(row.userId);
    if (row.wantListId !== null) {
      const want = byId.get(row.wantListId)!;
      expect(want.userId, `${at}: row ${row.id} want owner`).toBe(row.userId);
      expect(want.listType, `${at}: row ${row.id} want type`).toBe("want");
      expect(lead.listType, `${at}: row ${row.id} holds two want lists`).not.toBe("want");
    }
    const push = (id: number, on: boolean) => sides.set(id, [...(sides.get(id) ?? []), on]);
    push(row.leadListId, row.state!.leadOnTrade);
    if (row.wantListId !== null) push(row.wantListId, row.state!.wantOnTrade);
  }
  for (const list of world.lists) {
    const held = sides.get(list.id);
    if (!held) {
      expect(list.discoverable, `${at}: list ${list.id} in no row`).toBe(false);
      continue;
    }
    expect(list.discoverable, `${at}: list ${list.id} discoverable`).toBe(held.some(Boolean));
  }
}

function wantInTwoRoles(world: World) {
  const leads = new Set(world.rows.map((row) => row.leadListId));
  return world.rows.some((row) => row.wantListId !== null && leads.has(row.wantListId));
}

type SharedWrite = { kind: "share" | "dropRow" | "downRow"; userId: string; change: PostChange };

function pickShared(world: World, rand: () => number): SharedWrite | null {
  const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)]!;
  const userId = pick(USERS);
  const own = ownOf(world, userId);
  const rows = rowsOf(world, userId);
  const roll = rand();
  if (roll < 0.5) {
    const leads = own.filter((list) => list.listType !== "want" && list.discoverable);
    if (leads.length === 0) return null;
    const lead = pick(leads);
    const ledRows = new Set(rows.map((row) => row.leadListId));
    const wants = own.filter(
      (list) =>
        list.listType === "want" &&
        !ledRows.has(list.id) &&
        !rows.some((row) => row.leadListId === lead.id && row.wantListId === list.id),
    );
    const want = wants.length > 0 && rand() < 0.6 ? pick(wants) : null;
    const flags = pick([
      { matchHave: true, matchSale: true },
      { matchHave: true, matchSale: false },
      { matchHave: false, matchSale: true },
    ]);
    return {
      kind: "share",
      userId,
      change: {
        newPost: true,
        pair: want ? [lead.id, want.id] : null,
        sides: [
          { listId: lead.id, on: true, openToOffers: sentOpenToOffers([userId, lead.id]) },
          ...(want ? [{ listId: want.id, on: true, ...flags }] : []),
        ],
      },
    };
  }
  if (rows.length === 0) return null;
  if (roll < 0.8) {
    const pairs = rows.filter((row) => row.wantListId !== null);
    if (pairs.length === 0) return null;
    const row = pick(pairs);
    const want = row.wantListId!;
    const dropLead = rand() < 0.5;
    return {
      kind: "dropRow",
      userId,
      change: {
        post: { row: row.id, lead: dropLead ? want : row.leadListId },
        unpair: [row.leadListId, want],
        sides: [
          {
            listId: row.leadListId,
            on: !dropLead,
            ...(dropLead ? {} : { openToOffers: sentOpenToOffers([row.id, "keep"]) }),
          },
          {
            listId: want,
            on: dropLead,
            ...(dropLead ? { openToOffers: sentOpenToOffers([row.id, "want"]) } : {}),
          },
        ],
      },
    };
  }
  const row = pick(rows);
  return {
    kind: "downRow",
    userId,
    change: {
      post: { row: row.id },
      sides: [row.leadListId, ...(row.wantListId === null ? [] : [row.wantListId])].map((id) => ({
        listId: id,
        on: false,
      })),
    },
  };
}

function sharedRun(seed: number) {
  const rand = mulberry32(seed);
  let world: World = { lists: [], rows: [], nextRow: 1_000_000 };
  let lastList = 0;
  const skipped = { twice: 0, wantRoles: 0 };
  for (let i = 0; i < 40; i++) {
    merged = false;
    const at = `shared seed ${seed} step ${i}`;
    clock = stepTime(seed, i);
    const kept = structuredClone(world);
    const special = rand() < 0.35 ? pickShared(world, rand) : null;
    const write = special ? null : pickWrite(world, rand, () => ++lastList);
    const twice =
      write?.kind === "delete" &&
      world.rows.filter((row) => row.leadListId === write.id || row.wantListId === write.id)
        .length > 1;
    try {
      if (special) {
        const { current } = locked(world, special.userId);
        writePosts(world, special.userId, current, special.change);
      } else byRows(world, write!);
    } catch (error) {
      if (!(error instanceof TwiceInOneWrite)) throw error;
      world = kept;
      skipped.twice++;
      continue;
    }
    if (wantInTwoRoles(world)) {
      world = kept;
      skipped.wantRoles++;
      continue;
    }
    if (special) sharedCounts[special.kind]++;
    if (twice) sharedCounts.deleteShared++;
    if (merged) sharedCounts.mergeShared++;
    checkWorld(world, at);
  }
  return skipped;
}

const CI_TIMEOUT = 60_000;

test(
  "the row writes leave what the link writes left, over 1,000 runs of 40 writes",
  () => {
    const counts: Counts = {
      post: 0,
      takeDown: 0,
      pair: 0,
      unpair: 0,
      swapWant: 0,
      deleteLead: 0,
      deleteWant: 0,
      createOnTrade: 0,
      createLinked: 0,
      createLinkedToPaired: 0,
      account: 0,
      bump: 0,
    };
    for (let seed = 1; seed <= 1000; seed++) differential(seed, counts);
    if (process.env.COUNTS) console.log(counts);
    for (const [transition, n] of Object.entries(counts)) {
      expect(n, `${transition} ran ${n} times`).toBeGreaterThanOrEqual(100);
    }
    if (process.env.COUNTS) console.log({ releads, moveKinds, editLead });
    expect(releads, "rows that changed their lead and kept their id").toBeGreaterThanOrEqual(100);
    expect(editLead, "Edit posts whose row took a new lead").toBeGreaterThanOrEqual(100);
    expect(moveKinds.D2, "D2 moves").toBeGreaterThanOrEqual(50);
    expect(moveKinds.D3, "D3 moves").toBeGreaterThanOrEqual(20);
    expect(moveKinds.takeover, "takeover moves").toBeGreaterThanOrEqual(1);
    expect(moveKinds.D1, "D1 moves").toBe(0);
  },
  CI_TIMEOUT,
);

test(
  "shared lists: a write changes only its own rows, over 1,000 runs of 40 writes",
  () => {
    shared = true;
    const skipped = { twice: 0, wantRoles: 0 };
    try {
      for (let seed = 1; seed <= 1000; seed++) {
        const run = sharedRun(seed);
        skipped.twice += run.twice;
        skipped.wantRoles += run.wantRoles;
      }
    } finally {
      shared = false;
    }
    if (process.env.COUNTS) console.log({ ...sharedCounts, skipped });
    expect(sharedCounts.share, "share").toBeGreaterThanOrEqual(1000);
    expect(sharedCounts.dropRow, "dropRow").toBeGreaterThanOrEqual(150);
    expect(sharedCounts.downRow, "downRow").toBeGreaterThanOrEqual(800);
    expect(sharedCounts.deleteShared, "a delete of a list in two rows").toBeGreaterThanOrEqual(200);
    expect(sharedCounts.mergeShared, "a merge into a shared list's row").toBeGreaterThanOrEqual(15);
  },
  CI_TIMEOUT,
);
