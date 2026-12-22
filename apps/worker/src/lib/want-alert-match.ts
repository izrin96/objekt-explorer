import { onePost } from "@repo/api/lib/notification-group";
import { collectionVerdict, type Holdings } from "@repo/api/lib/trade-rank";
import {
  type AlertMatch,
  type AlertMatchMode,
  type AlertReason,
  type AlertType,
  NOTIFICATION_DEFAULTS,
  type NotificationType,
} from "@repo/api/schemas/notification";

export type AlertList = {
  id: number;
  userId: string;
  slug: string;
  name: string;
  ownerName: string;
  swapPair: boolean;
};

export type AlertPair = {
  direction: "forward" | "reverse";
  offerListId: number;
  wantListId: number;
  slug: string;
  objektId: string | null;
  postId: number;
  hidden?: boolean;
  forSale: boolean;
  /** false on a match kept only to bring a hidden post back; it never alerts */
  forAlert?: boolean;
};

export type AlertInput<P extends AlertPair = AlertPair> = {
  pairs: P[];
  lists: ReadonlyMap<number, AlertList>;
  addresses: ReadonlyMap<string, ReadonlySet<string>>;
  holdings: Holdings;
  prefs: ReadonlyMap<string, boolean>;
};

export type AlertKey = { wantListId: number; sourceListId: number; collectionSlug: string };

export type Alert = {
  type: AlertType;
  userId: string;
  list: { id: number; slug: string; name: string };
  key: AlertKey;
  match: AlertMatch;
  postId: number | null;
};

export const alertKeyId = (key: AlertKey) =>
  `${key.wantListId}:${key.sourceListId}:${key.collectionSlug}`;

export const prefKey = (userId: string, type: NotificationType) => `${userId}:${type}`;
export const mutualKey = (recipientId: string, listId: number, partnerId: string) =>
  `${recipientId}:${listId}:${partnerId}`;

const none: ReadonlySet<string> = new Set();

type Judged<P> =
  | { kind: "skip" }
  | { kind: "unowned"; group: P[] }
  | {
      kind: "ok";
      group: P[];
      alert: Omit<Alert, "postId">;
      mode: AlertMatchMode;
      forSale: boolean;
      partnerId: string;
    };

const mayAlert = (pair: AlertPair) => pair.forAlert !== false;

function groupPairs<P extends AlertPair>(pairs: P[]) {
  const groups = new Map<string, P[]>();
  for (const pair of pairs) {
    const id = `${pair.direction}:${alertKeyId({
      wantListId: pair.wantListId,
      sourceListId: pair.offerListId,
      collectionSlug: pair.slug,
    })}`;
    const group = groups.get(id);
    if (group) group.push(pair);
    else groups.set(id, [pair]);
  }
  return [...groups.values()];
}

function judge<P extends AlertPair>(input: AlertInput<P>, group: P[]): Judged<P> {
  const [first] = group;
  if (!first) return { kind: "skip" };
  const offer = input.lists.get(first.offerListId);
  const want = input.lists.get(first.wantListId);
  if (!offer || !want || offer.userId === want.userId) return { kind: "skip" };

  const forward = first.direction === "forward";
  const type: AlertType = forward ? "want_match" : "have_wanted";
  const recipient = forward ? want : offer;
  const partner = forward ? offer : want;
  const key = prefKey(recipient.userId, type);

  if (!(input.prefs.get(key) ?? NOTIFICATION_DEFAULTS[type])) return { kind: "skip" };
  const forSale = group.some((pair) => pair.forSale);
  const mode: AlertMatchMode = !forSale && recipient.swapPair ? "mutual" : "any";

  if (tradable(input, group, offer) === "unowned") return { kind: "unowned", group };

  return {
    kind: "ok",
    group,
    mode,
    forSale,
    partnerId: partner.userId,
    alert: {
      type,
      userId: recipient.userId,
      list: { id: recipient.id, slug: recipient.slug, name: recipient.name },
      key: { wantListId: want.id, sourceListId: offer.id, collectionSlug: first.slug },
      match: {
        collectionSlug: first.slug,
        partnerName: partner.ownerName,
        sourceListSlug: partner.slug,
      },
    },
  };
}

function tradable<P extends AlertPair>(
  input: AlertInput<P>,
  group: P[],
  offer: AlertList,
): "ok" | "unowned" {
  const { verdict } = collectionVerdict(
    group.map((pair) => ({ listId: pair.offerListId, slug: pair.slug, objektId: pair.objektId })),
    input.addresses.get(offer.userId) ?? none,
    input.holdings,
  );
  return verdict === "ok" ? "ok" : "unowned";
}

export type Unhide = { userId: string; postId: number };

export function selectUnhides<P extends AlertPair>(
  input: AlertInput<P>,
): { unhides: Unhide[]; unowned: P[] } {
  const unhides = new Map<string, Unhide>();
  const unowned: P[] = [];
  for (const group of groupPairs(input.pairs)) {
    const [first] = group;
    if (!first || !group.some((pair) => pair.hidden)) continue;
    const offer = input.lists.get(first.offerListId);
    const want = input.lists.get(first.wantListId);
    if (!offer || !want || offer.userId === want.userId) continue;

    if (tradable(input, group, offer) === "unowned") {
      unowned.push(...group);
      continue;
    }
    const userId = (first.direction === "forward" ? want : offer).userId;
    for (const pair of group) {
      if (pair.hidden) unhides.set(`${userId}:${pair.postId}`, { userId, postId: pair.postId });
    }
  }
  return { unhides: [...unhides.values()], unowned };
}

export type MutualQuestion = {
  recipientId: string;
  list: { id: number; slug: string };
  partnerIds: Set<string>;
};

export function mutualQuestions<P extends AlertPair>(input: AlertInput<P>) {
  const asks = new Map<string, MutualQuestion>();
  for (const group of groupPairs(input.pairs.filter(mayAlert))) {
    const judged = judge(input, group);
    if (judged.kind !== "ok" || judged.mode !== "mutual") continue;
    const { userId, list } = judged.alert;
    const id = `${userId}:${list.id}`;
    const ask = asks.get(id) ?? {
      recipientId: userId,
      list: { id: list.id, slug: list.slug },
      partnerIds: new Set<string>(),
    };
    ask.partnerIds.add(judged.partnerId);
    asks.set(id, ask);
  }
  return [...asks.values()];
}

export function selectAlerts<P extends AlertPair>(
  input: AlertInput<P>,
  mutual: ReadonlySet<string> = none,
): { alerts: Alert[]; unowned: P[]; notMutual: P[] } {
  const alerts: Alert[] = [];
  const unowned: P[] = [];
  const notMutual: P[] = [];
  for (const group of groupPairs(input.pairs.filter(mayAlert))) {
    const judged = judge(input, group);
    if (judged.kind === "unowned") unowned.push(...judged.group);
    if (judged.kind !== "ok") continue;
    if (
      judged.mode === "mutual" &&
      !mutual.has(mutualKey(judged.alert.userId, judged.alert.list.id, judged.partnerId))
    ) {
      notMutual.push(...judged.group);
      continue;
    }
    const reason: AlertReason | undefined = judged.forSale
      ? "sale"
      : judged.mode === "mutual"
        ? "swap"
        : undefined;
    const match = reason ? { ...judged.alert.match, reason } : judged.alert.match;
    alerts.push({
      ...judged.alert,
      match,
      postId: onePost(judged.group.map((pair) => pair.postId)),
    });
  }
  return { alerts, unowned, notMutual };
}

type EntryPair = AlertPair & { entryId: number };
export type Match = { entryId: number; listId: number };
export type Waiting = Match & { recipientId: string; partnerId: string; forAlert: boolean };

/** The other person's entry and the recipient's list, which name a match while it waits. */
export const matchOf = (pair: EntryPair): Match => ({
  entryId: pair.entryId,
  listId: pair.direction === "forward" ? pair.wantListId : pair.offerListId,
});
export const matchId = ({ entryId, listId }: Match) => `${entryId}:${listId}`;

/** What a run leaves out for now: `forAlert` still to alert, `forPost` to bring a hidden post back. */
export function waitingOf(
  lists: AlertInput["lists"],
  forAlert: readonly EntryPair[],
  forPost: readonly EntryPair[],
): Waiting[] {
  const rows = new Map<string, Waiting>();
  const add = (pair: EntryPair, alerts: boolean) => {
    const offer = lists.get(pair.offerListId);
    const want = lists.get(pair.wantListId);
    if (!offer || !want) return;
    const [recipient, partner] = pair.direction === "forward" ? [want, offer] : [offer, want];
    const match = matchOf(pair);
    if (rows.has(matchId(match))) return;
    rows.set(matchId(match), {
      ...match,
      recipientId: recipient.userId,
      partnerId: partner.userId,
      forAlert: alerts,
    });
  };
  for (const pair of forAlert) add(pair, true);
  for (const pair of forPost) add(pair, false);
  return [...rows.values()];
}

/** The matches that wait no more: alerted, or kept only for a hidden post that is now back. */
export function settledOf<P extends EntryPair>(
  input: AlertInput<P>,
  alerts: readonly Alert[],
  unhides: readonly Unhide[],
): Match[] {
  const alerted = new Set(alerts.map((alert) => `${alert.type}:${alertKeyId(alert.key)}`));
  const back = new Set(unhides.map((unhide) => `${unhide.userId}:${unhide.postId}`));
  const settled = input.pairs.filter((pair) => {
    const forward = pair.direction === "forward";
    if (!mayAlert(pair)) {
      const recipient = input.lists.get(forward ? pair.wantListId : pair.offerListId);
      return recipient !== undefined && back.has(`${recipient.userId}:${pair.postId}`);
    }
    const key = {
      wantListId: pair.wantListId,
      sourceListId: pair.offerListId,
      collectionSlug: pair.slug,
    };
    return alerted.has(`${forward ? "want_match" : "have_wanted"}:${alertKeyId(key)}`);
  });
  return [...new Map(settled.map((pair) => [matchId(matchOf(pair)), matchOf(pair)])).values()];
}

export function alertTally(alerts: readonly Pick<Alert, "type" | "match">[]) {
  const count = (keep: (alert: Pick<Alert, "type" | "match">) => boolean) =>
    alerts.filter(keep).length;
  return {
    "alerts want_match": count((alert) => alert.type === "want_match"),
    "alerts have_wanted": count((alert) => alert.type === "have_wanted"),
    "alerts for sale": count((alert) => alert.match.reason === "sale"),
    "alerts can swap": count((alert) => alert.match.reason === "swap"),
  };
}

export type Cut<T> =
  | { complete: true; taken: T[] }
  | { complete: false; taken: T[]; oversized: number | null };

export function wholeEntries<T extends { entryId: number }>(rows: T[], limit: number): Cut<T> {
  if (rows.length <= limit) return { complete: true, taken: rows };
  const cutEntry = rows[limit]!.entryId;
  const taken = rows.slice(0, limit).filter((row) => row.entryId !== cutEntry);
  return { complete: false, taken, oversized: taken.length === 0 ? cutEntry : null };
}

export function listProgress(
  pending: number[],
  progress: ReadonlyMap<number, number>,
  consumed: { entryId: number; listId: number }[],
  complete: boolean,
): { done: number[]; progress: Map<number, number> } {
  const last = consumed.at(-1);
  if (complete || !last) return { done: pending, progress: new Map() };
  const done = pending.filter((id) => id < last.listId);
  const next = new Map<number, number>();
  for (const id of pending) {
    const after = progress.get(id);
    if (id > last.listId && after !== undefined) next.set(id, after);
  }
  next.set(last.listId, last.entryId);
  return { done, progress: next };
}
