import { type ExactWants, wantedVersions } from "@repo/api/lib/exact-wants";
import { onePost } from "@repo/api/lib/notification-group";
import { collectionVerdict, entryVerdict, type Holdings } from "@repo/api/lib/trade-rank";
import {
  type AlertMatch,
  type AlertMatchMode,
  type AlertReason,
  type AlertType,
  NOTIFICATION_DEFAULTS,
  type NotificationType,
} from "@repo/api/schemas/notification";
import { OBJEKT_VERSIONS, type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { REPRINTS_FROM } from "./reprint-rule";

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
  /** absent when no want asks for a version; `holdings` has the version of each copy one asks about */
  exact?: ExactWants;
  told?: Told;
};

export type AlertKey = { wantListId: number; sourceListId: number; collectionSlug: string };

export type Alert = {
  type: AlertType;
  userId: string;
  list: { id: number; slug: string; name: string };
  key: AlertKey;
  match: AlertMatch;
  postId: number | null;
  versions?: ObjektVersion[];
  copies?: string[];
};

export const alertKeyId = (key: AlertKey) =>
  `${key.wantListId}:${key.sourceListId}:${key.collectionSlug}`;

const keyOf = (pair: AlertPair): AlertKey => ({
  wantListId: pair.wantListId,
  sourceListId: pair.offerListId,
  collectionSlug: pair.slug,
});

const isVersion = (mark: string): mark is ObjektVersion =>
  (OBJEKT_VERSIONS as readonly string[]).includes(mark);

/**
 * The rows an alert writes to `want_alert_sent`: the plain slug, and `slug#<version>` for each
 * version it tells of. An alert for Any about a copy too new for a version writes
 * `slug#<token id>`, so a want set to that version later knows it was told. `stops` are the rows
 * that keep a later run from sending it again: one of them must be new for the alert to go out.
 */
export function sentKeys(
  { key, versions, copies = [] }: Pick<Alert, "key" | "versions" | "copies">,
  versionOf: ReadonlyMap<string, ObjektVersion | null>,
): { stops: AlertKey[]; also: AlertKey[] } {
  const { wantListId, sourceListId, collectionSlug: slug } = key;
  const rowsOf = (slugs: string[]) =>
    [...new Set(slugs)].map((collectionSlug) => ({ wantListId, sourceListId, collectionSlug }));
  if (versions) return { stops: rowsOf(versions.map((v) => wantKey(slug, v))), also: [key] };
  const about = copies.flatMap((id) => {
    const version = versionOf.get(id);
    if (version === undefined) return [];
    return [version === null ? `${slug}#${id}` : wantKey(slug, version)];
  });
  return { stops: [key], also: rowsOf(about) };
}

/** By `alertKeyId` of the plain row: the versions told, and the token ids told before their mark. */
export type Told = ReadonlyMap<string, readonly string[]>;

export function toldOf(rows: Iterable<AlertKey & { sentAt: number }>): Told {
  const told = new Map<string, string[]>();
  for (const { sentAt, ...key } of rows) {
    const [slug = "", mark] = key.collectionSlug.split("#");
    // an alert from before the first reprint was sold can only have been about an original
    const about = mark ?? (sentAt < REPRINTS_FROM ? "original" : null);
    if (about === null) continue;
    const id = alertKeyId({ ...key, collectionSlug: slug });
    told.set(id, [...(told.get(id) ?? []), about]);
  }
  return told;
}

export const copiesTold = (told: Told) =>
  [...told.values()].flat().filter((mark) => !isVersion(mark));

const typeOf = (pair: AlertPair): AlertType =>
  pair.direction === "forward" ? "want_match" : "have_wanted";

export const prefKey = (userId: string, type: NotificationType) => `${userId}:${type}`;
export const userOfPref = (key: string) => key.slice(0, key.lastIndexOf(":"));
export const mutualKey = (recipientId: string, listId: number, partnerId: string) =>
  `${recipientId}:${listId}:${partnerId}`;

const none: ReadonlySet<string> = new Set();

type Judged<P> = {
  unowned: P[];
  undecided: P[];
  ok: {
    group: P[];
    alert: Omit<Alert, "postId">;
    mode: AlertMatchMode;
    forSale: boolean;
    partnerId: string;
  } | null;
};

const skipped = { unowned: [], undecided: [], ok: null };

const mayAlert = (pair: AlertPair) => pair.forAlert !== false;

function groupPairs<P extends AlertPair>(pairs: P[]) {
  const groups = new Map<string, P[]>();
  for (const pair of pairs) {
    const id = `${typeOf(pair)}:${alertKeyId(keyOf(pair))}`;
    const group = groups.get(id);
    if (group) group.push(pair);
    else groups.set(id, [pair]);
  }
  return [...groups.values()];
}

function pairsByVersion<P extends AlertPair>(input: AlertInput<P>, group: P[], first: P) {
  const fits = new Map<ObjektVersion | null, P[]>();
  const undecided: P[] = [];
  const wanted = input.exact ? wantedVersions(input.exact, first.wantListId, first.slug) : [null];
  if (wanted.includes(null)) return { fits: fits.set(null, group), undecided };

  const versionOf = (objektId: string) => input.holdings.objekts.get(objektId)?.version ?? null;
  const told = input.told?.get(alertKeyId(keyOf(first))) ?? [];
  const toldVersions = told.map((mark) => (isVersion(mark) ? mark : versionOf(mark)));
  const open = wanted.filter((version) => !toldVersions.includes(version));
  for (const pair of group) {
    if (open.length === 0 || pair.objektId === null || told.includes(pair.objektId)) continue;
    const version = versionOf(pair.objektId);
    if (version === null) undecided.push(pair);
    else if (open.includes(version)) fits.set(version, [...(fits.get(version) ?? []), pair]);
  }
  return { fits, undecided };
}

/** Each version is judged alone, so one its owner can't trade yet is not told with the other. */
function sortPairs<P extends AlertPair>(
  input: AlertInput<P>,
  group: P[],
  first: P,
  offer: AlertList,
) {
  const { fits, undecided } = pairsByVersion(input, group, first);
  const ok: P[] = [];
  const unowned: P[] = [];
  const versions: ObjektVersion[] = [];
  for (const [version, pairs] of fits) {
    if (!tradable(input, pairs, offer)) {
      unowned.push(...pairs);
      continue;
    }
    ok.push(...pairs);
    if (version) versions.push(version);
  }
  return { ok, unowned, undecided, versions };
}

function judge<P extends AlertPair>(input: AlertInput<P>, group: P[]): Judged<P> {
  const [first] = group;
  if (!first) return skipped;
  const offer = input.lists.get(first.offerListId);
  const want = input.lists.get(first.wantListId);
  if (!offer || !want || offer.userId === want.userId) return skipped;

  const forward = first.direction === "forward";
  const type = typeOf(first);
  const recipient = forward ? want : offer;
  const partner = forward ? offer : want;
  const key = prefKey(recipient.userId, type);

  if (!(input.prefs.get(key) ?? NOTIFICATION_DEFAULTS[type])) return skipped;
  const { ok, unowned, undecided, versions } = sortPairs(input, group, first, offer);
  if (ok.length === 0) return { unowned, undecided, ok: null };

  const forSale = ok.some((pair) => pair.forSale);
  return {
    unowned,
    undecided,
    ok: {
      group: ok,
      mode: !forSale && recipient.swapPair ? "mutual" : "any",
      forSale,
      partnerId: partner.userId,
      alert: {
        type,
        userId: recipient.userId,
        list: { id: recipient.id, slug: recipient.slug, name: recipient.name },
        key: keyOf(first),
        match: {
          collectionSlug: first.slug,
          partnerName: partner.ownerName,
          sourceListSlug: partner.slug,
        },
        ...(versions.length > 0 ? { versions } : copiesOf(input, ok, offer)),
      },
    },
  };
}

function copiesOf<P extends AlertPair>(input: AlertInput<P>, pairs: P[], offer: AlertList) {
  const addresses = input.addresses.get(offer.userId) ?? none;
  const copies = pairs.flatMap(({ offerListId: listId, slug, objektId }) =>
    objektId && entryVerdict({ listId, slug, objektId }, addresses, input.holdings) === "ok"
      ? [objektId]
      : [],
  );
  return copies.length > 0 ? { copies: [...new Set(copies)] } : {};
}

function tradable<P extends AlertPair>(
  input: AlertInput<P>,
  group: P[],
  offer: AlertList,
): boolean {
  const { verdict } = collectionVerdict(
    group.map((pair) => ({ listId: pair.offerListId, slug: pair.slug, objektId: pair.objektId })),
    input.addresses.get(offer.userId) ?? none,
    input.holdings,
  );
  return verdict === "ok";
}

export type Unhide = { userId: string; postId: number };

export function selectUnhides<P extends AlertPair>(
  input: AlertInput<P>,
): { unhides: Unhide[]; unowned: P[]; undecided?: P[] } {
  const unhides = new Map<string, Unhide>();
  const unowned: P[] = [];
  const undecided: P[] = [];
  for (const group of groupPairs(input.pairs)) {
    const [first] = group;
    if (!first || !group.some((pair) => pair.hidden)) continue;
    const offer = input.lists.get(first.offerListId);
    const want = input.lists.get(first.wantListId);
    if (!offer || !want || offer.userId === want.userId) continue;

    const sorted = sortPairs(input, group, first, offer);
    unowned.push(...sorted.unowned);
    undecided.push(...sorted.undecided);
    const userId = (first.direction === "forward" ? want : offer).userId;
    for (const pair of sorted.ok) {
      if (pair.hidden) unhides.set(`${userId}:${pair.postId}`, { userId, postId: pair.postId });
    }
  }
  return { unhides: [...unhides.values()], unowned, ...(undecided.length > 0 && { undecided }) };
}

export type MutualQuestion = {
  recipientId: string;
  list: { id: number; slug: string };
  partnerIds: Set<string>;
};

export function mutualQuestions<P extends AlertPair>(input: AlertInput<P>) {
  const asks = new Map<string, MutualQuestion>();
  for (const group of groupPairs(input.pairs.filter(mayAlert))) {
    const judged = judge(input, group).ok;
    if (judged?.mode !== "mutual") continue;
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
): { alerts: Alert[]; unowned: P[]; notMutual: P[]; undecided?: P[] } {
  const alerts: Alert[] = [];
  const unowned: P[] = [];
  const undecided: P[] = [];
  const notMutual: P[] = [];
  for (const group of groupPairs(input.pairs.filter(mayAlert))) {
    const { ok: judged, ...waits } = judge(input, group);
    unowned.push(...waits.unowned);
    undecided.push(...waits.undecided);
    if (!judged) continue;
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
  return { alerts, unowned, notMutual, ...(undecided.length > 0 && { undecided }) };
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

export function settledOf<P extends EntryPair>(
  input: AlertInput<P>,
  alerts: readonly Alert[],
  unhides: readonly Unhide[],
  /** still left out by this run: a group can alert through one copy while another waits */
  waiting: readonly Match[] = [],
): Match[] {
  const alerted = new Set(alerts.map((alert) => `${alert.type}:${alertKeyId(alert.key)}`));
  const back = new Set(unhides.map((unhide) => `${unhide.userId}:${unhide.postId}`));
  const waits = new Set(waiting.map(matchId));
  const settled = input.pairs.filter((pair) => {
    if (waits.has(matchId(matchOf(pair)))) return false;
    if (mayAlert(pair)) return alerted.has(`${typeOf(pair)}:${alertKeyId(keyOf(pair))}`);
    const recipient = input.lists.get(matchOf(pair).listId);
    return recipient !== undefined && back.has(`${recipient.userId}:${pair.postId}`);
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
