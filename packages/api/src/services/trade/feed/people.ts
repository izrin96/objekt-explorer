import type { ValidObjekt } from "@repo/lib/types/objekt";

import { iso } from "../../../lib/time";
import { askedSideOf } from "../../../lib/trade-feed";
import {
  buildPeopleOrder,
  EXTRA_PEOPLE_READS,
  ORDER_LIMIT,
  orderReader,
  ordersFingerprint,
  type PeopleOrder,
  readBatches,
  readBudget,
  resumeAt,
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
  const sections = [
    {
      section: "mutual" as const,
      people: mutual.map((person) => ({ id: person.userId })),
    },
    {
      section: "oneWay" as const,
      people: oneWay
        .filter((person) => keptOneWay.has(person.userId))
        .map((person) => ({ id: person.userId })),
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
 * changes mid-scroll moves no one. An order that is gone, or was built for other filters, is built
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
  const read = await readBatches({
    need: PEOPLE_PAGE_SIZE,
    budget: readBudget(EXTRA_PEOPLE_READS),
    fetch: reader.fetch,
    load: (rows) =>
      loadPeople(
        ctx,
        query,
        rows.map((row) => row.id),
      ),
  });
  const sectionOf = new Map(order.people.map((entry) => [entry.id, entry.section]));

  const people = read.taken.map(({ person }) => ({
    ...person,
    section:
      mode === "any"
        ? sectionOf.get(person.userId) === "mutual"
          ? ("mutual" as const)
          : ("oneWay" as const)
        : undefined,
  }));

  const last = read.dry ? undefined : read.examined;
  const lastTaken = read.taken.at(-1);
  if (last && built) await savePeopleOrder(viewerId, token, filters, order);

  return {
    people,
    nextCursor: last && {
      bumpedAt:
        last.bumpedAt ??
        (lastTaken ? iso(lastTaken.newest)! : (cursor?.bumpedAt ?? new Date(0).toISOString())),
      userId: last.id,
      lead,
      order: token,
      at: reader.position(),
    },
    collections: await collectionsOf(people),
  };
}
