import type { ValidObjekt } from "@repo/lib/types/objekt";

import { iso } from "../../../lib/time";
import { askedSideOf } from "../../../lib/trade-feed";
import {
  buildPeopleOrder,
  EXTRA_PEOPLE_READS,
  ORDER_LIMIT,
  orderReader,
  ordersFingerprint,
  type OrderRow,
  type OrderSection,
  type PeopleOrder,
  readBatches,
  readBudget,
  resumeAt,
  sectionOf,
} from "../../../lib/trade-people-order";
import { mutualPeople, type toPartnerIdentity } from "../../../lib/trade-rank";
import { matchIndexOf } from "../../../lib/trade-viewer";
import { unique } from "../../../lib/unique";
import { type BrowseMatchMode, PEOPLE_PAGE_SIZE, type PeopleInput } from "../../../schemas/trade";
import { fetchCollectionsBySlug } from "../../list/collections";
import { getOneWayPeople } from "../matches/one-way";
import type { PersonMatch } from "../matches/person";
import { type LoadContext, loadPosts, mutualPeopleOf, resolveFeed } from "./posts";
import { type FeedQuery, fetchBumpPeople, fetchFeedOwners, fetchPersonRows } from "./query";
import { loadPeopleOrder, orderToken, savePeopleOrder } from "./scope";

type PersonPosts = Awaited<ReturnType<typeof loadPosts>>["posts"];

type Loaded = {
  person: {
    userId: string;
    identity: ReturnType<typeof toPartnerIdentity>;
    handle: string | null;
    user: PersonPosts[number]["user"];
    reputation: PersonPosts[number]["reputation"];
    messageable: boolean;
    counts: PersonMatch["counts"] | undefined;
    posts: Omit<
      PersonPosts[number],
      "userId" | "user" | "reputation" | "identity" | "handle" | "person" | "messageable"
    >[];
  };
  newest: string;
};

type PeopleContext = LoadContext & Pick<FeedQuery, "reprints"> & { input: PeopleInput };

async function loadPeople(ctx: LoadContext, query: FeedQuery, ids: string[]): Promise<Loaded[]> {
  const rows = await fetchPersonRows(query, ids);
  const { posts, identities } = await loadPosts(ctx, rows, rows.length);
  const atOf = new Map(rows.map((row) => [row.post_id, row.cursor_at]));
  const byUser = Map.groupBy(posts, (post) => post.userId);
  return ids.flatMap((id): Loaded[] => {
    const group = byUser.get(id);
    const first = group?.[0];
    if (!group || !first) return [];
    const newest = group.map((post) => atOf.get(post.id)!).reduce((a, b) => (b > a ? b : a));
    return [
      {
        newest,
        person: {
          userId: id,
          identity: identities.get(id) ?? first.identity,
          handle: first.handle,
          user: first.user,
          reputation: first.reputation,
          messageable: first.messageable,
          counts: first.person?.counts,
          posts: group.map(
            ({ userId, user, reputation, identity, handle, person, messageable, ...post }) => post,
          ),
        },
      },
    ];
  });
}

function feedQueryOf(
  ctx: Pick<
    PeopleContext,
    "viewerId" | "input" | "slugs" | "version" | "reprints" | "match" | "skipHiddenPosts"
  >,
  type: FeedQuery["type"],
): FeedQuery {
  return {
    viewerId: ctx.viewerId,
    type,
    asked: askedSideOf(type, ctx.version),
    slugs: ctx.slugs,
    reprints: ctx.reprints,
    slug: ctx.input.slug ?? null,
    matches: ctx.match ? matchIndexOf(ctx.match.compared, ctx.reprints !== undefined) : null,
    skipHiddenPosts: ctx.skipHiddenPosts,
  };
}

async function buildOrder(
  ctx: PeopleContext,
  mode: BrowseMatchMode,
  query: FeedQuery,
  lead: string | undefined,
): Promise<{ order: PeopleOrder; mutual: Set<string> }> {
  const { match, input } = ctx;
  const oneWay = match && mode === "any" ? await getOneWayPeople(match.userId, match.sides) : [];
  const listsSwaps = input.type === "all" || input.type === "wtt";
  const mutualUnderAny = listsSwaps ? mutualPeople(oneWay) : [];
  const ranked = match && mode === "mutual" ? await mutualPeopleOf(match) : mutualUnderAny;
  const [keptWtt, keptOneWay] = await Promise.all([
    fetchFeedOwners(
      feedQueryOf(ctx, "wtt"),
      ranked.map((person) => person.userId),
    ),
    fetchFeedOwners(
      query,
      oneWay.map((person) => person.userId),
    ),
  ]);
  const mutual = ranked.filter((person) => keptWtt.has(person.userId));
  const rankOf = new Map(oneWay.map((person, rank) => [person.userId, rank]));
  const ranks = (people: { userId: string }[]) =>
    people.map(({ userId }) => ({ id: userId, rank: rankOf.get(userId) }));
  const sections = [
    { section: "mutual" as const, people: ranks(mutual) },
    {
      section: "oneWay" as const,
      people: ranks(oneWay.filter((person) => keptOneWay.has(person.userId))),
    },
  ];
  const mutualIds = new Set(mutual.map((person) => person.userId));
  const head = buildPeopleOrder(sections, lead);
  if (mode === "mutual") return { order: { people: head.people }, mutual: mutualIds };

  const room = ORDER_LIMIT - head.people.length;
  const tail = await fetchBumpPeople(query, {
    limit: room + 1,
    excludeOwners: [...head.people.map((entry) => entry.id), ...(lead ? [lead] : [])],
  });
  const atOf = new Map(tail.map((row) => [row.user_id, iso(row.cursor_at)!]));
  const built = buildPeopleOrder(
    [...sections, { people: tail.map((row) => ({ id: row.user_id })) }],
    lead,
  );
  const last = built.people.at(-1);
  const after =
    last && !last.section ? { bumpedAt: atOf.get(last.id)!, userId: last.id } : undefined;
  return {
    order: { people: built.people, ...(built.capped ? { more: { after } } : {}) },
    mutual: mutualIds,
  };
}

type OpenedOrder = {
  order: PeopleOrder;
  token: string;
  start: number;
  built?: { mutual: Set<string> };
};

async function openOrder(
  ctx: PeopleContext,
  mode: BrowseMatchMode,
  query: FeedQuery,
  lead: string | undefined,
  filters: string,
): Promise<OpenedOrder> {
  const { viewerId, input } = ctx;
  const { cursor } = input;
  if (cursor) {
    const stored = await loadPeopleOrder(viewerId, cursor.order, filters);
    if (stored) return { order: stored, token: cursor.order, start: cursor.at };
  }
  const { order, mutual } = await buildOrder(ctx, mode, query, lead);
  return {
    order,
    token: orderToken(filters, order),
    start: cursor ? resumeAt(order.people, cursor) : 0,
    built: { mutual },
  };
}

async function collectionsOf(people: Pick<Loaded["person"], "posts">[]) {
  const drawn = unique(
    people.flatMap((person) =>
      person.posts.flatMap((post) =>
        post.sides
          .flatMap((s) => [
            ...(s.first ? [s.first] : []),
            ...s.items.map((i) => i.slug),
            ...(s.sets ?? []).flatMap((set) => [set.name.first].concat(set.slugs)),
            ...s.rules.flatMap((r) => [...r.samples, ...r.matchedSlugs]),
          ])
          .concat(post.ruleMatches.map((found) => found.slug)),
      ),
    ),
  );
  const rows = await fetchCollectionsBySlug(drawn, []);
  return Object.fromEntries(rows.map((c) => [c.slug, c])) as Record<string, ValidObjekt>;
}

/**
 * Trade as people: 12 a page, each with every post the feed keeps for them. Page 1 works out the
 * whole order and stores it; later pages go on by position in it, so a ranking or a bump that
 * changes mid-scroll moves no one but a person a filter takes out of Can swap: they are shown at
 * their place in One way, and the order is stored again. An order that is gone, or was built for other filters, is built
 * again and the page goes on from the cursor's person. A first-page `person` lists only that person's row, or none, with no further pages.
 */
export async function peopleFeed(viewerId: string | null, input: PeopleInput) {
  const empty = { people: [], nextCursor: undefined, collections: {} };
  const resolved = await resolveFeed(viewerId, input);
  if (!resolved) return empty;
  const { viewer, slugs, match, version, reprints } = resolved;
  const mode = match ? resolved.mode : "off";
  const { cursor } = input;

  const lead = cursor ? cursor.lead : input.person;
  const skipHiddenPosts = !(input.person && !cursor);
  const type = mode === "mutual" ? "wtt" : input.type;
  const ctx: PeopleContext = {
    viewerId,
    viewer,
    input,
    asked: askedSideOf(type, version),
    slugs,
    version,
    reprints,
    match,
    skipHiddenPosts,
  };
  const query = feedQueryOf(ctx, type);
  if (input.person && !cursor) {
    const person = input.person;
    const mutual =
      mode !== "mutual" ||
      (match ? await mutualPeopleOf(match) : []).some((ranked) => ranked.userId === person);
    const led = mutual ? (await loadPeople(ctx, query, [person]))[0] : undefined;
    const people = led ? [{ ...led.person, section: undefined }] : [];
    return { people, nextCursor: undefined, collections: await collectionsOf(people) };
  }
  const filters = ordersFingerprint({
    facets: {
      artist: input.artist,
      member: input.member,
      season: input.season,
      class: input.class,
      on_offline: input.on_offline,
      collection: input.collection,
    },
    type: input.type,
    slug: input.slug ?? null,
    mode,
    listId: match?.sides.listId ?? null,
    lead: lead ?? null,
    version: input.version,
  });

  const opened = await openOrder(ctx, mode, query, lead, filters);
  const { order, token, built } = opened;

  const rebuiltPastEnd = built && opened.start > order.people.length;
  const excluded = order.people.flatMap((entry) =>
    rebuiltPastEnd && !entry.section ? [] : [entry.id],
  );
  const reader = orderReader(
    order,
    opened.start,
    cursor && { bumpedAt: cursor.bumpedAt, userId: cursor.userId },
    async (after, limit) => {
      const found = await fetchBumpPeople(query, {
        limit,
        cursor: after,
        excludeOwners: lead ? [...excluded, lead] : excluded,
      });
      return found.map((row) => ({ bumpedAt: iso(row.cursor_at)!, userId: row.user_id }));
    },
  );
  const loaded = new Map<string, Loaded>();
  const sections = new Map<string, OrderSection | undefined>();
  let lastRead: OrderRow | undefined;
  const read = await readBatches({
    need: PEOPLE_PAGE_SIZE,
    budget: readBudget(EXTRA_PEOPLE_READS),
    fetch: async (limit) => {
      const batch = await reader.fetch(limit);
      lastRead = batch.rows.at(-1) ?? lastRead;
      const found = await loadPeople(
        ctx,
        query,
        batch.rows.map((row) => row.id),
      );
      for (const one of found) loaded.set(one.person.userId, one);
      if (mode !== "any") return batch;
      const left = new Set<string>();
      for (const { id, section: ranked } of batch.rows) {
        const section = sectionOf(ranked, loaded.get(id)?.person.posts ?? []);
        sections.set(id, section);
        if (ranked === "mutual" && section === "oneWay") left.add(id);
      }
      return left.size > 0 ? reader.toOneWay(left) : batch;
    },
    load: async (rows) => rows.flatMap((row) => loaded.get(row.id) ?? []),
  });

  const people = read.taken.map(({ person }) => ({
    ...person,
    section: sections.get(person.userId),
  }));

  // a batch whose people all moved further on examined no one, and the feed still goes on
  const last = read.dry ? undefined : (read.examined ?? lastRead);
  const lastTaken = read.taken.at(-1);
  const moved = reader.people() !== order.people;
  const kept = moved ? { ...order, people: reader.people() } : order;
  const keptToken = moved ? orderToken(filters, kept) : token;
  if (last && (built || moved)) await savePeopleOrder(viewerId, keptToken, filters, kept);

  return {
    people,
    nextCursor: last && {
      bumpedAt:
        last.bumpedAt ??
        (lastTaken ? iso(lastTaken.newest)! : (cursor?.bumpedAt ?? new Date(0).toISOString())),
      userId: last.id,
      lead,
      order: keptToken,
      at: reader.position(),
    },
    collections: await collectionsOf(people),
  };
}
