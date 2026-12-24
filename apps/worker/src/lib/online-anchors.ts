import { V1_CUTOFF_MS } from "@repo/lib/serial";

import type { AnchorConflict, AnchorRefusal, ConfirmedSerial } from "./cosmo-anchors";
import type { ManualAnchor } from "./serial-math";

type OnlineRow = { id: string; serial: number; mintedAt: string };

const isPostCutoff = (row: { mintedAt: string }) => Date.parse(row.mintedAt) >= V1_CUTOFF_MS;

const highestPreCutoff = (rows: readonly OnlineRow[]) =>
  rows.reduce((max, r) => (!isPostCutoff(r) && r.serial > max ? r.serial : max), 0);

const runsBackwards = (inTokenOrder: readonly { serial: number }[]) =>
  inTokenOrder.some((k, i) => i > 0 && k.serial < inTokenOrder[i - 1]!.serial);

// A place is a token's index in token id order, and a serial is its place plus the count. Tokens
// of one second need not be neighbours: another second's can lie between them.
type Known = { place: number; serial: number };
type Second = { places: number[]; known: Known[] };
type Swap = Second & { count: number };

const between = (second: Second, from: number, end = Infinity): Second => ({
  places: second.places.filter((place) => place >= from && place < end),
  known: second.known.filter((k) => k.place >= from && k.place < end),
});

function fitsAsSwap({ places, known }: Second, count: number) {
  const own = new Set(places.map((place) => place + count));
  return (
    places.length > 1 &&
    known.every((k) => own.has(k.serial)) &&
    new Set(known.map((k) => k.serial)).size === known.length
  );
}

function findSwaps(first: number, times: readonly number[], known: readonly Known[]) {
  const byTime = new Map<number, Second>();
  for (const [place, time] of times.entries()) {
    const second = byTime.get(time);
    if (second) second.places.push(place);
    else byTime.set(time, { places: [place], known: [] });
  }
  const secondOf = (k: Known) => byTime.get(times[k.place]!)!;
  for (const k of known) secondOf(k).known.push(k);

  const isOn = (k: Known, count: number) => k.serial === k.place + count;

  const canSwap = (part: Second, count: number) =>
    fitsAsSwap(part, count) && part.places[0]! + count >= first;
  const isSwappable = (k: Known, from: number, count: number) =>
    fitsAsSwap(between(secondOf(k), from), count);

  const countReturns = (part: Second, from: number, count: number) => {
    const last = part.known.at(-1)!.place;
    for (const later of known.slice(known.findLastIndex((k) => k.place <= last) + 1)) {
      if (secondOf(later).known.some((k) => k.place > last && isOn(k, count))) return true;
      if (!isSwappable(later, from, count)) return false;
    }
    return false;
  };

  const isReversed = ({ places, known: own }: Second, count: number) =>
    runsBackwards(
      known.filter(
        (k) =>
          k.place >= places[0]! &&
          k.place <= own.at(-1)!.place &&
          (isOn(k, count) || own.includes(k)),
      ),
    );

  const stretches = [{ from: 0, reach: 0, count: first }];
  const swaps: Swap[] = [];
  const swapped = new Set<Known>();
  const swap = (part: Second, count: number) => {
    swaps.push({ ...part, count });
    for (const k of part.known) swapped.add(k);
  };
  for (const [i, k] of known.entries()) {
    const { from, reach, count } = stretches.at(-1)!;
    if (swapped.has(k) || isOn(k, count)) continue;

    const second = secondOf(k);
    const stepAhead = known
      .slice(i + 1)
      .find((o) => secondOf(o) !== second && !isOn(o, count) && !isSwappable(o, from, count));
    const part = [from, reach]
      .map((start) => between(second, start, stepAhead?.place))
      .find((p) => canSwap(p, count) && (isReversed(p, count) || countReturns(p, from, count)));
    if (part) {
      swap(part, count);
      continue;
    }

    const before = known.slice(0, i).findLast((o) => secondOf(o) !== second);
    const rest = between(second, before ? before.place + 1 : 0);
    const counts = runsBackwards(rest.known)
      ? rest.places
          .map((place) => k.serial - place)
          .filter((c) => canSwap(rest, c))
          .toSorted((a, b) => Math.abs(a - count) - Math.abs(b - count))
      : [];
    const step = counts.find((c) => countReturns(rest, k.place, c)) ?? counts[0];
    if (step !== undefined) swap(rest, step);
    stretches.push({
      from: k.place,
      reach: i > 0 ? known[i - 1]!.place + 1 : 0,
      count: step ?? k.serial - k.place,
    });
  }
  return { stretches, swaps };
}

function numberFrom(first: number, times: readonly number[], known: readonly Known[]) {
  const { stretches, swaps } = findSwaps(first, times, known);
  const serials = stretches.flatMap(({ from, count }, i) =>
    times.slice(from, stretches[i + 1]?.from).map((_, j) => from + j + count),
  );
  const unswapped = new Map(known.map((k) => [k, k.serial] as const));
  for (const { places, known: own, count } of swaps) {
    const taken = new Set(own.map((k) => k.serial));
    const left = places.map((place) => place + count).filter((serial) => !taken.has(serial));
    const free = places.filter((place) => !own.some((k) => k.place === place));
    free.forEach((place, i) => (serials[place] = left[i]!));
    for (const k of own) unswapped.set(k, k.place + count);
  }
  for (const k of known) serials[k.place] = k.serial;

  const clash = (earlier: Known, later: Known) =>
    earlier.serial > later.serial && unswapped.get(earlier)! >= unswapped.get(later)!;
  const backwards =
    runsBackwards(known) && known.some((k, i) => known.slice(0, i).some((e) => clash(e, k)));
  return { serials, backwards };
}

export function planOnlineSerials(
  rows: readonly OnlineRow[],
  confirmed: readonly ConfirmedSerial[],
  manual: readonly ManualAnchor[],
) {
  const postCutoff = rows.filter(isPostCutoff).toSorted((a, b) => Number(a.id) - Number(b.id));
  const placeOf = new Map(postCutoff.map((r, place) => [Number(r.id), place] as const));

  const refused: AnchorRefusal[] = [];
  const pinned = new Map<number, number>();
  for (const m of manual) {
    const place = placeOf.get(m.tokenId);
    if (place !== undefined) pinned.set(place, m.serial);
    else {
      refused.push({
        tokenId: m.tokenId,
        objektNo: m.serial,
        reason: "manual anchor not on a post-cutoff token of the collection",
      });
    }
  }

  const kept: { tokenId: number; objektNo: number }[] = [];
  const known = new Map(pinned);
  for (const c of confirmed) {
    const tokenId = Number(c.tokenId);
    const place = placeOf.get(tokenId);
    if (place === undefined) {
      refused.push({ tokenId, objektNo: c.objektNo, reason: "not found in the collection" });
    } else if (!pinned.has(place)) {
      kept.push({ tokenId, objektNo: c.objektNo });
      known.set(place, c.objektNo);
    }
  }

  const first = highestPreCutoff(rows) + 1;
  const times = postCutoff.map((r) => Date.parse(r.mintedAt));
  const number = (serialAt: ReadonlyMap<number, number>) =>
    numberFrom(
      first,
      times,
      [...serialAt]
        .map(([place, serial]) => ({ place, serial }))
        .toSorted((a, b) => a.place - b.place),
    );
  const withReads = number(known);
  const { serials } = withReads.backwards ? number(pinned) : withReads;
  const used = withReads.backwards ? pinned : known;
  const conflicts: AnchorConflict[] = withReads.backwards
    ? kept
        .toSorted((a, b) => a.tokenId - b.tokenId)
        .map((k) => ({ tokenId: k.tokenId, objektNo: k.objektNo, pinnedSerial: null }))
    : [];
  return {
    updates: postCutoff.flatMap((r, place) =>
      r.serial === serials[place] ? [] : [{ id: r.id, newSerial: serials[place]! }],
    ),
    anchored: new Set([...used.keys()].map((place) => postCutoff[place]!.id)),
    conflicts,
    refused,
  };
}

export function checkOnlineManualAnchor(
  rows: { id: string; mintedAt: string; serial: number }[],
  anchor: ManualAnchor,
  stored: readonly ManualAnchor[],
): string | null {
  if (!Number.isInteger(anchor.serial) || anchor.serial < 1) {
    return `serial ${anchor.serial} is below 1`;
  }
  const highestPre = highestPreCutoff(rows);
  if (anchor.serial <= highestPre) {
    return `serial ${anchor.serial} is not above the highest pre-cutoff serial ${highestPre}`;
  }
  const row = rows.find((r) => Number(r.id) === anchor.tokenId);
  if (!row) {
    return `token ${anchor.tokenId} not found in the collection`;
  }
  if (!isPostCutoff(row)) {
    return `token ${anchor.tokenId} was minted before the v1 cutoff`;
  }
  const others = stored.filter((a) => a.tokenId !== anchor.tokenId);
  if (runsBackwards([...others, anchor].toSorted((a, b) => a.tokenId - b.tokenId))) {
    return `serial ${anchor.serial} on token ${anchor.tokenId} runs backwards against another manual anchor`;
  }
  return null;
}
