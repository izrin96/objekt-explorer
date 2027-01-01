import { db } from "@repo/db";
import { notification, notificationPref, offer } from "@repo/db/schema";
import { and, count, desc, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";
import type * as z from "zod";

import { alertPostKey, alertPostSources, type AlertPostRow } from "../lib/alert-post-pages";
import { attachEarlier, GROUPED_TYPES, type RankedNote } from "../lib/notification-groups";
import { shownCancelReason } from "../lib/offer-rules";
import { iso } from "../lib/time";
import { onTradeRowsSql } from "../lib/trade-sql";
import { publishNotify } from "../realtime";
import {
  EARLIER_LIMIT,
  KIND_TYPES,
  type listNotificationsInputSchema,
  LISTED_NOTIFICATION_TYPES,
  ALERT_MATCH_DEFAULT,
  ALERT_TYPES,
  type AlertMatchMode,
  type AlertType,
  NOTIFICATION_DEFAULTS,
  NOTIFICATION_PAGE_SIZE,
  NOTIFICATION_TYPES,
  type NoteEvent,
  type Notification,
  type NotificationType,
  notificationSchema,
  RETENTION_DAYS,
  type SetAlertMatchInput,
  type SetPrefInput,
} from "../schemas/notification";
import { tradeHandle } from "../schemas/trade-person";
import { loadIdentities } from "./account/identities";
import { fetchCollectionsBySlug } from "./list/collections";
import { feedWhere, postsCteFor } from "./trade/feed/query";
import { matchableListSql } from "./trade/lists";
import { fetchAddresses } from "./trade/matches/holdings";

function withGroup(
  item: Notification,
  updates: number | undefined,
  under: readonly Notification[],
): Notification {
  if (updates === undefined) return item;
  if (item.type === "offer") {
    const earlier = under.filter(
      (note): note is Extract<NoteEvent, { type: "offer" }> => note.type === "offer",
    );
    return { ...item, updates, earlier };
  }
  if (item.type === "trade") {
    const earlier = under.filter(
      (note): note is Extract<NoteEvent, { type: "trade" }> => note.type === "trade",
    );
    return { ...item, updates, earlier };
  }
  return item;
}

function alertPostsSql(viewerId: string, postIds: number[]) {
  const where = feedWhere({
    viewerId,
    type: "all",
    slugs: null,
    slug: null,
    matches: null,
    skipHiddenPosts: false,
  });
  return sql`
    WITH ${postsCteFor(
      onTradeRowsSql(sql`${matchableListSql("l")} AND tp.id = ANY(${sql.param(postIds)}::int[])`),
    )}
    SELECT posts.post_id, posts.type, posts.partner_id, posts.user_id, anchor.slug
    FROM posts
    JOIN lists anchor ON anchor.id = posts.id
    WHERE ${sql.join(where, sql` AND `)}
  `;
}

async function alertPostPages(userId: string, items: readonly Notification[]) {
  const wanted = items.flatMap((item) =>
    (item.type === "want_match" || item.type === "have_wanted") &&
    typeof item.payload.post === "number"
      ? [{ type: item.type, postId: item.payload.post }]
      : [],
  );
  const pages = new Map<string, { handle: string; slug: string }>();
  if (wanted.length === 0) return pages;

  const result = await db.execute<AlertPostRow>(
    alertPostsSql(userId, [...new Set(wanted.map((w) => w.postId))]),
  );
  const sources = alertPostSources(wanted, result.rows);
  const addresses = await fetchAddresses([
    ...new Set([...sources.values()].map((row) => row.user_id)),
  ]);
  for (const [key, row] of sources) {
    const handle = tradeHandle(addresses.filter((a) => a.userId === row.user_id));
    if (handle) pages.set(key, { handle, slug: row.slug });
  }
  return pages;
}

async function openOffers(items: readonly Notification[]) {
  const ids = items.flatMap((item) => (item.type === "offer" ? [item.payload.offerId] : []));
  if (ids.length === 0) return new Set<number>();
  const rows = await db
    .select({ id: offer.id })
    .from(offer)
    .where(and(inArray(offer.id, ids), eq(offer.status, "open"), gt(offer.expiresAt, sql`now()`)));
  return new Set(rows.map((row) => row.id));
}

export async function listNotifications(
  userId: string,
  { kind, cursor }: z.infer<typeof listNotificationsInputSchema>,
) {
  const key = sql<string>`CASE WHEN ${notification.type} IN (${sql.join(
    GROUPED_TYPES.map((type) => sql`${type}`),
    sql`, `,
  )}) THEN ${notification.groupKey} ELSE 'row:' || ${notification.id} END`;
  const ranked = db.$with("ranked").as(
    db
      .select({
        id: notification.id,
        type: notification.type,
        payload: notification.payload,
        readAt: notification.readAt,
        createdAt: notification.createdAt,
        key: key.as("key"),
        rank: sql<number>`(row_number() OVER (PARTITION BY ${key} ORDER BY ${notification.createdAt} DESC, ${notification.id} DESC))::int`.as(
          "rank",
        ),
        updates: sql<number>`(count(*) OVER (PARTITION BY ${key}))::int - 1`.as("updates"),
      })
      .from(notification)
      .where(
        and(
          eq(notification.userId, userId),
          kind === "all" ? undefined : inArray(notification.type, [...KIND_TYPES[kind]]),
          or(
            isNull(notification.readAt),
            gt(notification.createdAt, sql`now() - make_interval(days => ${RETENTION_DAYS})`),
          ),
        ),
      ),
  );
  const heads = db.$with("heads").as(
    db
      .select({
        headKey: sql<string>`${ranked.key}`.as("head_key"),
        headAt: sql<string>`${ranked.createdAt}`.as("head_at"),
        headId: sql<number>`${ranked.id}`.as("head_id"),
      })
      .from(ranked)
      .where(
        and(
          eq(ranked.rank, 1),
          cursor === undefined
            ? undefined
            : sql`(${ranked.createdAt}, ${ranked.id}) < (${cursor.at}::timestamptz, ${cursor.id})`,
        ),
      )
      .orderBy(desc(ranked.createdAt), desc(ranked.id))
      .limit(NOTIFICATION_PAGE_SIZE + 1),
  );
  const rows = await db
    .with(ranked, heads)
    .select({
      id: ranked.id,
      type: ranked.type,
      payload: ranked.payload,
      readAt: ranked.readAt,
      createdAt: ranked.createdAt,
      key: ranked.key,
      rank: ranked.rank,
      updates: ranked.updates,
    })
    .from(ranked)
    .innerJoin(heads, eq(ranked.key, heads.headKey))
    .where(lte(ranked.rank, EARLIER_LIMIT + 1))
    .orderBy(desc(heads.headAt), desc(heads.headId), ranked.rank);

  const headRows = rows.filter((row) => row.rank === 1);
  const page = headRows.slice(0, NOTIFICATION_PAGE_SIZE);
  const last = page.at(-1);
  const onPage = new Set(page.map((row) => row.key));

  const ranks = rows.flatMap((row): RankedNote<Notification>[] => {
    if (!onPage.has(row.key)) return [];
    const parsed = notificationSchema.safeParse({
      id: row.id,
      type: row.type,
      payload: row.payload,
      readAt: iso(row.readAt),
      createdAt: new Date(row.createdAt).toISOString(),
    });
    return parsed.success ? [{ key: row.key, updates: row.updates, item: parsed.data }] : [];
  });
  const firstOf = new Set(page.map((row) => row.id));
  const headNotes = ranks.filter(({ item }) => firstOf.has(item.id));
  const earlierNotes = ranks.filter(({ item }) => !firstOf.has(item.id));

  const identities = await loadIdentities(
    ranks.flatMap(({ item }) =>
      item.type === "offer" || item.type === "trade" ? [item.payload.partner.userId] : [],
    ),
  );
  const withCurrentPartner = <N extends Notification>(item: N): N => {
    if (item.type !== "offer" && item.type !== "trade") return item;
    const known = identities.get(item.payload.partner.userId);
    const partner = {
      ...item.payload.partner,
      name: known?.identity.name ?? item.payload.partner.name,
      image: known?.account.image ?? null,
    };
    if (item.type === "trade") return { ...item, payload: { ...item.payload, partner } };
    const reason = shownCancelReason(item.payload.reason);
    const gone = reason === null ? undefined : item.payload.gone;
    return { ...item, payload: { ...item.payload, partner, reason, gone } };
  };
  const items = attachEarlier(headNotes, earlierNotes).map(({ head, updates, earlier }) =>
    withGroup(
      withCurrentPartner(head.item),
      updates,
      (earlier ?? []).map(({ item }) => withCurrentPartner(item)),
    ),
  );

  const [postPages, open] = await Promise.all([alertPostPages(userId, items), openOffers(items)]);
  const withLiveState = (item: Notification): Notification => {
    if (item.type === "offer") return { ...item, open: open.has(item.payload.offerId) };
    if (item.type !== "want_match" && item.type !== "have_wanted") return item;
    const post =
      typeof item.payload.post === "number"
        ? postPages.get(alertPostKey(item.type, item.payload.post))
        : null;
    return post ? { ...item, postPage: post } : item;
  };

  const collections = await fetchCollectionsBySlug(
    items
      .flatMap((item) => [item, ...("earlier" in item ? (item.earlier ?? []) : [])])
      .flatMap((item) => {
        if (item.type === "want_match" || item.type === "have_wanted") {
          return item.payload.latest.map((match) => match.collectionSlug);
        }
        if (item.type === "offer") {
          const gone = item.payload.gone ?? [];
          return [...(item.payload.objekts ?? []), ...gone.map((g) => g.collectionSlug)];
        }
        return item.type === "trade" ? (item.payload.objekts ?? []) : [];
      }),
    [],
  );

  return {
    items: items.map(withLiveState),
    nextCursor:
      headRows.length > NOTIFICATION_PAGE_SIZE && last ? { at: last.createdAt, id: last.id } : null,
    collections: Object.fromEntries(
      collections.map((c) => [
        c.slug,
        {
          member: c.member,
          artist: c.artist,
          season: c.season,
          collectionNo: c.collectionNo,
          thumbnailImage: c.thumbnailImage,
        },
      ]),
    ),
  };
}

export function unreadNotificationCount(userId: string) {
  return db.$count(
    notification,
    and(
      eq(notification.userId, userId),
      isNull(notification.readAt),
      inArray(notification.type, [...LISTED_NOTIFICATION_TYPES]),
    ),
  );
}

/** The unread count of each bell tab; sanction and connection notices are in neither. */
export async function unreadNotificationTabs(userId: string) {
  const rows = await db
    .select({ type: notification.type, count: count() })
    .from(notification)
    .where(and(eq(notification.userId, userId), isNull(notification.readAt)))
    .groupBy(notification.type);
  const unreadOf = (types: readonly string[]) =>
    rows.reduce((sum, row) => (types.includes(row.type) ? sum + row.count : sum), 0);
  return { trades: unreadOf(KIND_TYPES.trades), alerts: unreadOf(KIND_TYPES.alerts) };
}

export async function notificationPrefs(userId: string) {
  const rows = await db
    .select({ type: notificationPref.type, enabled: notificationPref.enabled })
    .from(notificationPref)
    .where(eq(notificationPref.userId, userId));
  const stored = new Map(rows.map((row) => [row.type, row.enabled]));
  return {
    enabled: Object.fromEntries(
      NOTIFICATION_TYPES.map((type) => [type, stored.get(type) ?? NOTIFICATION_DEFAULTS[type]]),
    ) as Record<NotificationType, boolean>,
    match: Object.fromEntries(ALERT_TYPES.map((type) => [type, ALERT_MATCH_DEFAULT])) as Record<
      AlertType,
      AlertMatchMode
    >,
  };
}

/** Marks the user's own unread rows among `ids` read; other tabs refresh only when one changed. */
export async function markNotificationsRead(userId: string, ids: number[]) {
  const updated = await db
    .update(notification)
    .set({ readAt: sql`now()` })
    .where(
      and(
        eq(notification.userId, userId),
        inArray(notification.id, ids),
        isNull(notification.readAt),
      ),
    )
    .returning({ id: notification.id });
  if (updated.length > 0) await publishNotify(userId);
}

/** Account-wide on every tab, like the count beside it. */
export async function markAllNotificationsRead(userId: string) {
  const updated = await db
    .update(notification)
    .set({ readAt: sql`now()` })
    .where(and(eq(notification.userId, userId), isNull(notification.readAt)))
    .returning({ id: notification.id });
  if (updated.length > 0) await publishNotify(userId);
}

export async function setNotificationPref(userId: string, { type, enabled }: SetPrefInput) {
  await db
    .insert(notificationPref)
    .values({ userId, type, enabled })
    .onConflictDoUpdate({
      target: [notificationPref.userId, notificationPref.type],
      set: { enabled },
    });
}

/** Kept one release for settings tabs opened before the switches. Never writes the stored `match`: a rollback relies on it being intact. */
export async function setAlertMatch(userId: string, { type, choice }: SetAlertMatchInput) {
  await setNotificationPref(userId, { type, enabled: choice !== "off" });
}
