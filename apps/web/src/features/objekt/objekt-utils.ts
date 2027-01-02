import { isCombinedMember } from "@repo/cosmo/member";
import { getCollectionEdition } from "@repo/lib/collection-edition";
import type { GridObjekt, ObjektTags, OwnedObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { joinList } from "@/lib/text";

function getMemberShortKeys(value: string) {
  return shortKeysByMember.get(value) ?? [];
}

const seasonShortNames: Record<string, string> = {
  spring: "Sp",
  summer: "Su",
  autumn: "A",
  winter: "W",
  cool: "Co",
};

function makeCollectionTags(objekt: ValidObjekt) {
  const seasonCode = objekt.season.charAt(0);
  const seasonNumber = objekt.season.slice(-2);
  const seasonInt = Number(seasonNumber);
  const seasonCodeRepeat = seasonCode.repeat(seasonInt);
  const collectionNoSlice = objekt.collectionNo.slice(0, -1);
  const season = objekt.season.slice(0, -2);

  const members = (objekt.members?.length ? objekt.members : [objekt.member]).filter(
    (member) => !isCombinedMember(member),
  );

  const tags = [
    objekt.artist,
    ...members,
    ...members.flatMap(getMemberShortKeys),
    season,
    objekt.season,
    ...(objekt.artist === "idntt"
      ? [`${seasonShortNames[season.toLowerCase()] ?? season}${seasonNumber}`]
      : [season + seasonInt, seasonCode + seasonNumber, seasonCode + seasonInt]),
    objekt.class,
    `${objekt.class.charAt(0)}co`,
    objekt.collectionNo,
    collectionNoSlice,
    ...(objekt.artist === "idntt"
      ? []
      : [`${seasonCodeRepeat}${objekt.collectionNo}`, `${seasonCodeRepeat}${collectionNoSlice}`]),
  ];

  if (isCombinedMember(objekt.member)) {
    const parts = objekt.member.split(/ x /i);
    tags.push(...parts);
    tags.push(parts.join("x"));
  }

  return tags.map((t) => t.toLowerCase());
}

export function mapObjektWithTag<T extends ValidObjekt>(objekt: T): T & ObjektTags {
  return {
    ...objekt,
    tags: makeCollectionTags(objekt),
    edition: getCollectionEdition(objekt),
  };
}

export function memberNames(objekt: ValidObjekt): string {
  return joinList(objekt.members.length > 0 ? objekt.members : [objekt.member], "compact");
}

export function isObjektOwned<T extends ValidObjekt>(objekt: T): objekt is T & OwnedObjekt {
  return "serial" in objekt;
}

export function copiesIn(objekts: readonly GridObjekt[]): number {
  return objekts.reduce((total, objekt) => total + (objekt.copies ?? 1), 0);
}

export function pinOrderOf(objekt: GridObjekt): number {
  return isObjektOwned(objekt) ? (objekt.pinOrder ?? 0) : 0;
}

export function ownedCopiesOf<T extends GridObjekt>(
  objekts: T[],
  objekt: ValidObjekt | null,
): (T & OwnedObjekt)[] {
  if (objekt === null) return [];
  return objekts.filter(
    (copy): copy is T & OwnedObjekt => isObjektOwned(copy) && copy.slug === objekt.slug,
  );
}

const shortformMembers: Record<string, string> = {
  sy: "SeoYeon",
  ham: "SeoYeon",
  hr: "HyeRin",
  jw: "JiWoo",
  cy: "ChaeYeon",
  yy: "YooYeon",
  sm: "SooMin",
  nk: "NaKyoung",
  naky: "NaKyoung",
  yb: "YuBin",
  yubam: "YuBin",
  k: "Kaede",
  kd: "Kaede",
  dh: "DaHyun",
  soda: "DaHyun",
  ktn: "Kotone",
  tone: "Kotone",
  yj: "YeonJi",
  kwak: "YeonJi",
  n: "Nien",
  ni: "Nien",
  sh: "SoHyun",
  ssaem: "SoHyun",
  park: "SoHyun",
  x: "Xinyu",
  xn: "Xinyu",
  m: "Mayu",
  my: "Mayu",
  l: "Lynn",
  ln: "Lynn",
  jb: "JooBin",
  jbn: "JooBin",
  hy: "HaYeon",
  hayoi: "HaYeon",
  so: "ShiOn",
  sion: "ShiOn",
  cw: "ChaeWon",
  s: "Sullin",
  sl: "Sullin",
  sulin: "Sullin",
  sa: "SeoAh",
  jy: "JiYeon",

  hj: "HeeJin",
  hs: "HaSeul",
  kl: "KimLip",
  js: "JinSoul",
  c: "Choerry",
  ch: "Choerry",
  choery: "Choerry",

  dhn: "DoHun",
  heju: "HeeJu",
  sje: "SunJae",
  mg: "MinGyeol",
  ti: "TaeIn",
  jae: "JaeYoung",
  jyg: "JaeYoung",
  jyoung: "JaeYoung",
  jh: "JuHo",
  jwn: "JiWoon",
  jiwon: "JiWoon",
  hh: "HwanHee",
  cm: "CheongMyeong",
  t: "Towa",
  tw: "Towa",
  kh: "KyuHyuk",
  nr: "NuRi",
  sj: "SeongJun",
  yjn: "YeJoon",
  yejon: "YeJoon",
  gb: "GyeongBeen",
  es: "EunSoo",
  gw: "GiWoong",
  jhn: "JooHeon",
  joheon: "JooHeon",
  gh: "GyungHo",
  ec: "EunChan",
  esg: "EunSung",
  dhg: "DoHyung",
  gr: "GyeongRyul",
  jho: "JiHoo",
};

const shortKeysByMember = new Map<string, string[]>();
for (const [key, member] of Object.entries(shortformMembers)) {
  shortKeysByMember.set(member, [...(shortKeysByMember.get(member) ?? []), key]);
}

export function getCollectionShortNo(
  objekt: Pick<ValidObjekt, "artist" | "season" | "collectionNo">,
) {
  if (objekt.artist === "idntt") {
    const prefix = objekt.season.slice(0, -2).toLowerCase();
    const shortName = seasonShortNames[prefix] ?? objekt.season.slice(0, -2);
    return `${shortName}${objekt.season.slice(-2)} ${objekt.collectionNo}`;
  }
  const seasonNumber = Number(objekt.season.slice(-2));
  if (seasonNumber < 2) return `${objekt.season.charAt(0)}${objekt.collectionNo}`;
  return `${objekt.season.charAt(0)}${seasonNumber} ${objekt.collectionNo}`;
}
