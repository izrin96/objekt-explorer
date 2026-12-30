import type { ListObjekt } from "@repo/lib/types/objekt";

import { type ListRuleDef, ruleLine } from "../schemas/list-rule";
import { followedRatio, type ListPost, listRatioInForce, ownRatioOf } from "../schemas/trade-ratio";
import { escapeCSV } from "./csv";

const HEADERS = [
  "collection_slug",
  "collection_id",
  "season",
  "member",
  "artist",
  "class",
  "collection_no",
  "on_offline",
  "serial",
  "token_id",
  "transferable",
  "price",
  "is_qyop",
  "note",
  "rule",
  "ratio",
  "version",
];

type CsvEntry = Pick<
  ListObjekt,
  | "slug"
  | "collectionId"
  | "season"
  | "member"
  | "artist"
  | "class"
  | "collectionNo"
  | "onOffline"
  | "price"
  | "isQyop"
  | "note"
  | "ratio"
  | "version"
> & { serial?: number | null; tokenId?: string | null; transferable?: boolean | null };

export function listCsv(
  entries: CsvEntry[],
  rules: (ListRuleDef & { ratio: number | null })[],
  list: { ratio: number | null; post: ListPost },
) {
  const blank = Array.from({ length: HEADERS.length - 3 }, () => "");
  const listRatio = listRatioInForce(list.ratio, list.post);
  const follows = followedRatio(list.ratio, list.post);
  const ratioOf = (own: number | null) => String(ownRatioOf(own, follows) ?? listRatio ?? "");
  return [
    HEADERS.join(","),
    ...rules.map((rule) =>
      [...blank, escapeCSV(ruleLine(rule)), ratioOf(rule.ratio), ""].join(","),
    ),
    ...entries.map((e) =>
      [
        e.slug,
        e.collectionId,
        e.season,
        e.member,
        e.artist,
        e.class,
        e.collectionNo,
        e.onOffline,
        e.serial,
        e.tokenId,
        e.transferable,
        e.price,
        e.isQyop,
        e.note,
        "",
        ratioOf(e.ratio),
        e.version,
      ]
        .map((v) => escapeCSV(String(v ?? "")))
        .join(","),
    ),
  ].join("\n");
}
