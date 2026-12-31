import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { versionOf } from "@/features/objekt/reprint";
import { type Lab, deltaE2000, parseLab } from "@/lib/color-distance";

import { isListedWithin } from "./listed-window";
import { DEFAULT_COLOR_SENSITIVITY, DEFAULT_SORT, type FilterSearch } from "./search-schema";
import { SORT_DEFAULT_DIR } from "./sort-options";

function parseCollectionNo(value: string) {
  const expression = /^([a-zA-Z]*)(\d{3})([azAZ]?)$/;
  const match = value.match(expression);
  if (!match) return null;
  const [, seasonCode = "", collectionNo = "", type = ""] = match;
  return {
    seasonCode: seasonCode.length > 0 ? seasonCode.charAt(0) : "",
    seasonNumber: seasonCode.length,
    collectionNo,
    type,
  };
}

function parseSerial(value: string) {
  const expression = /\d+/;
  const match = value.match(expression);
  if (!match) return null;
  return Number(match[0]);
}

function getObjektBreakdown(objekt: ValidObjekt) {
  return {
    collectionNo: objekt.collectionNo.substring(0, 3).toLowerCase(),
    seasonCode: objekt.season.charAt(0).toLowerCase(),
    seasonNumber: Number(objekt.season.slice(-2)),
    type: objekt.collectionNo.charAt(3).toLowerCase(),
  };
}

function toSeasonKey(seasonCode: string, seasonNumber: number) {
  return String(seasonNumber).padStart(2, "0") + seasonCode;
}

function searchFilter(keyword: string, objekt: GridObjekt) {
  if (keyword.startsWith("#") && isObjektOwned(objekt)) {
    const [start, end] = keyword.split("-").map(parseSerial);
    if (!start) return false;
    return objekt.serial >= start && objekt.serial <= (end ?? start);
  }

  if (!keyword.startsWith("#") && keyword.includes("-")) {
    const [start, end] = keyword.split("-").map(parseCollectionNo);
    if (!start || !end) return false;
    if (objekt.artist === "idntt") return false;

    const breakdown = getObjektBreakdown(objekt);
    const hasSeason = start.seasonNumber > 0 || end.seasonNumber > 0;

    if (hasSeason) {
      const startSeasonKey = toSeasonKey(
        start.seasonCode || end.seasonCode || "a",
        start.seasonNumber || end.seasonNumber,
      );
      const endSeasonKey = toSeasonKey(
        end.seasonCode || start.seasonCode || "z",
        end.seasonNumber || start.seasonNumber || 99,
      );
      const objectSeasonKey = toSeasonKey(breakdown.seasonCode, breakdown.seasonNumber);
      if (objectSeasonKey < startSeasonKey || objectSeasonKey > endSeasonKey) return false;
    }

    return (
      breakdown.collectionNo >= start.collectionNo &&
      breakdown.collectionNo <= end.collectionNo &&
      breakdown.type >= (start.type || "a") &&
      breakdown.type <= (end.type || start.type || "z")
    );
  }

  return objekt.tags.includes(keyword);
}

function getSortDate(obj: GridObjekt) {
  return obj.entryId !== undefined
    ? obj.entryId
    : isObjektOwned(obj)
      ? new Date(obj.receivedAt).getTime()
      : new Date(obj.createdAt).getTime();
}

export function searchMatcher(search: string | undefined) {
  const queries = (search ?? "")
    .toLowerCase()
    .split(",")
    .map((group) =>
      group
        .trim()
        .split(" ")
        .map((term) => term.trim())
        .filter(Boolean),
    )
    .filter((group) => group.length > 0);
  if (queries.length === 0) return null;
  return (objekt: GridObjekt) =>
    queries.some((group) =>
      group.every((term) =>
        term.startsWith("!") ? !searchFilter(term.slice(1), objekt) : searchFilter(term, objekt),
      ),
    );
}

const parsedColors = new Map<string, Lab | null>();

function parsedColor(objekt: GridObjekt): Lab | null {
  const key = objekt.backgroundColor.trim();
  let color = parsedColors.get(key);
  if (color === undefined) {
    color = parseLab(key);
    if (color === null) {
      console.error(`Error parsing background color for ${objekt.slug}`, objekt.backgroundColor);
    }
    parsedColors.set(key, color);
  }
  return color;
}

function currentUnixSeconds() {
  return Math.floor(Date.now() / 1000);
}

export function filterObjekts<T extends GridObjekt>(
  filters: FilterSearch,
  objekts: T[],
  nowSec: number = currentUnixSeconds(),
): T[] {
  const matchesSearch = searchMatcher(filters.search);

  const targetColor = filters.color ? parseLab(filters.color) : null;

  const memberSet = filters.member ? new Set(filters.member.map((a) => a.toLowerCase())) : null;
  const artistSet = filters.artist ? new Set(filters.artist.map((a) => a.toLowerCase())) : null;
  const classSet = filters.class ? new Set(filters.class) : null;
  const seasonSet = filters.season ? new Set(filters.season) : null;
  const onOfflineSet = filters.on_offline ? new Set(filters.on_offline) : null;
  const editionSet = filters.edition ? new Set(filters.edition) : null;
  const collectionSet = filters.collection
    ? new Set(filters.collection.map((a) => a.toLowerCase()))
    : null;

  return objekts.filter((a) => {
    if (memberSet) {
      const members = a.members.length > 0 ? a.members : [a.member];
      if (!members.some((m) => memberSet.has(m.toLowerCase()))) return false;
    }

    if (artistSet && !artistSet.has(a.artist.toLowerCase())) return false;

    if (classSet && !classSet.has(a.class)) return false;

    if (seasonSet && !seasonSet.has(a.season)) return false;

    if (collectionSet && !collectionSet.has(a.collectionNo.toLowerCase())) return false;

    if (onOfflineSet && !onOfflineSet.has(a.onOffline)) return false;

    if (filters.transferable && isObjektOwned(a) && !a.transferable) return false;
    if (filters.transferable && a.copies !== undefined) return false;

    if (filters.version !== undefined && versionOf(a) !== filters.version) return false;

    if (editionSet && (!a.edition || !editionSet.has(a.edition))) {
      return false;
    }

    if (
      filters.locked !== undefined &&
      isObjektOwned(a) &&
      (a.isLocked ?? false) !== filters.locked
    ) {
      return false;
    }

    if (filters.priced === true && (a.floorPrice === null || a.floorPrice === undefined)) {
      return false;
    }

    if (filters.floor_min !== undefined || filters.floor_max !== undefined) {
      const floors = a.floorLines?.map((line) => line.floorPrice) ?? [a.floorPrice];
      const inRange = (floor: number | null | undefined) =>
        floor !== null &&
        floor !== undefined &&
        (filters.floor_min === undefined || floor >= filters.floor_min) &&
        (filters.floor_max === undefined || floor <= filters.floor_max);
      if (!floors.some(inRange)) return false;
    }

    if (
      filters.listed !== undefined &&
      a.listedAt !== undefined &&
      !isListedWithin(a.listedAt, filters.listed, nowSec)
    ) {
      return false;
    }

    if (matchesSearch && !matchesSearch(a)) return false;

    if (targetColor) {
      const color = parsedColor(a);
      if (color === null) return false;
      const deltaE = deltaE2000(targetColor, color);
      if (deltaE > (filters.colorSensitivity ?? DEFAULT_COLOR_SENSITIVITY)) return false;
    }

    return true;
  });
}

const collator = new Intl.Collator();

function ranks(values: Iterable<string>, compare: (a: string, b: string) => number) {
  const rank = new Map<string, number>();
  let previous: string | undefined;
  let place = 0;
  for (const value of [...new Set(values)].toSorted(compare)) {
    if (previous !== undefined && compare(previous, value) !== 0) place += 1;
    rank.set(value, place);
    previous = value;
  }
  return rank;
}

export function sortObjekts<T extends GridObjekt>(
  data: T[],
  filters: FilterSearch,
  compareMember: (a: string, b: string) => number,
  compareSeason: (a: string, b: string) => number,
  rarityMap?: Map<string, number>,
): T[] {
  let objekts = data;

  const sort = filters.sort ?? DEFAULT_SORT;
  const sortDir = filters.sort_dir ?? SORT_DEFAULT_DIR[sort];
  const dir = sortDir === "asc" ? 1 : -1;

  if (sort === "date" || sort === "rare") {
    if (sort === "rare" && !rarityMap) return [];
    const keyed = objekts.map((objekt) => ({
      objekt,
      date: getSortDate(objekt),
      rarity: rarityMap ? (rarityMap.get(objekt.slug) ?? Infinity) : 0,
    }));
    keyed.sort((a, b) => {
      if (sort === "rare" && a.rarity !== b.rarity) return dir * (a.rarity - b.rarity);
      return dir * (a.date - b.date);
    });
    objekts = keyed.map((entry) => entry.objekt);
  } else if (sort === "season" || sort === "collectionNo" || sort === "member") {
    const member = ranks(
      objekts.map((objekt) => objekt.member),
      compareMember,
    );
    const season = ranks(
      objekts.map((objekt) => objekt.season),
      compareSeason,
    );
    const number = ranks(
      objekts.map((objekt) => objekt.collectionNo),
      collator.compare,
    );
    const keyed = objekts.map((objekt) => ({
      objekt,
      member: member.get(objekt.member)!,
      season: season.get(objekt.season)!,
      number: number.get(objekt.collectionNo)!,
    }));
    keyed.sort(
      sort === "member"
        ? (a, b) => dir * (a.member - b.member) || a.season - b.season || a.number - b.number
        : (a, b) =>
            (sort === "season" ? dir * (a.season - b.season) : 0) ||
            dir * (a.number - b.number) ||
            a.member - b.member,
    );
    objekts = keyed.map((entry) => entry.objekt);
  } else if (sort === "serial") {
    if (sortDir === "desc") {
      objekts = objekts.toSorted((a, b) =>
        isObjektOwned(a) && isObjektOwned(b) ? b.serial - a.serial : 0,
      );
    } else {
      objekts = objekts.toSorted((a, b) =>
        isObjektOwned(a) && isObjektOwned(b) ? a.serial - b.serial : 0,
      );
    }
  } else if (sort === "price") {
    objekts = objekts.toSorted((a, b) => {
      const priceA = a.set ? null : (a.price ?? null);
      const priceB = b.set ? null : (b.price ?? null);
      if (priceA === null && priceB === null) return 0;
      if (priceA === null) return 1;
      if (priceB === null) return -1;
      return sortDir === "asc" ? priceA - priceB : priceB - priceA;
    });
  } else if (sort === "floor") {
    objekts = objekts.toSorted((a, b) => {
      const floorA = a.floorPrice ?? null;
      const floorB = b.floorPrice ?? null;
      if (floorA === null && floorB === null) return 0;
      if (floorA === null) return 1;
      if (floorB === null) return -1;
      return sortDir === "asc" ? floorA - floorB : floorB - floorA;
    });
  } else if (sort === "listedAt") {
    objekts = objekts.toSorted((a, b) => {
      const listedA = a.listedAt ?? 0;
      const listedB = b.listedAt ?? 0;
      return sortDir === "asc" ? listedA - listedB : listedB - listedA;
    });
  } else if (sort === "supply") {
    objekts = objekts.toSorted(compareSupply(sortDir));
  }

  return objekts;
}

type SupplyRow = Pick<GridObjekt, "slug" | "listingCount" | "floorPrice" | "listedAt">;

export function compareSupply(dir: "asc" | "desc") {
  return (a: SupplyRow, b: SupplyRow): number => {
    const countA = a.listingCount ?? 0;
    const countB = b.listingCount ?? 0;
    if (countA !== countB) return dir === "asc" ? countA - countB : countB - countA;
    const floorA = a.floorPrice ?? null;
    const floorB = b.floorPrice ?? null;
    if (floorA !== floorB) {
      if (floorA === null) return 1;
      if (floorB === null) return -1;
      return floorA - floorB;
    }
    const listedA = a.listedAt ?? 0;
    const listedB = b.listedAt ?? 0;
    if (listedA !== listedB) return listedB - listedA;
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
  };
}
