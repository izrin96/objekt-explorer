import { describe, expect, test } from "bun:test";

import type { ListRuleDef } from "../schemas/list-rule";
import type { PostSays } from "../schemas/trade-ratio";
import { listCsv } from "./list-csv";

type Entry = Parameters<typeof listCsv>[0][number];

const entry: Entry = {
  slug: "yooyeon-cream02-201z",
  collectionId: "Cream02 YooYeon 201Z",
  season: "Cream02",
  member: "YooYeon",
  artist: "triples",
  class: "Special",
  collectionNo: "201Z",
  onOffline: "online",
  price: null,
  isQyop: false,
  note: null,
  ratio: null,
};

const rule: ListRuleDef & { ratio: number | null } = {
  kind: "set",
  artist: "tripleS",
  season: null,
  collectionNo: null,
  class: null,
  editions: [],
  members: [],
  prio: [],
  skipOwned: false,
  version: null,
  ratio: 3,
};

const NO_RATIO = { ratio: null, post: null };

const lines = (csv: string) => csv.split("\n");

describe("listCsv", () => {
  test("the header keeps its column order, version last", () => {
    expect(lines(listCsv([], [], NO_RATIO))[0]).toBe(
      "collection_slug,collection_id,season,member,artist,class,collection_no,on_offline,serial,token_id,transferable,price,is_qyop,note,rule,ratio,version",
    );
  });

  test("an owned copy fills serial, token and transferable; an any-copy entry leaves them empty", () => {
    const [, owned, any] = lines(
      listCsv([{ ...entry, serial: 12, tokenId: "4001", transferable: true }, entry], [], NO_RATIO),
    );
    expect(owned).toBe(
      "yooyeon-cream02-201z,Cream02 YooYeon 201Z,Cream02,YooYeon,triples,Special,201Z,online,12,4001,true,,false,,,,",
    );
    expect(any).toBe(
      "yooyeon-cream02-201z,Cream02 YooYeon 201Z,Cream02,YooYeon,triples,Special,201Z,online,,,,,false,,,,",
    );
  });

  test("rules come first, named in the rule column, and each row falls back to the list's ratio", () => {
    const [, ruleRow, entryRow] = lines(
      listCsv([entry], [{ ...rule, ratio: null }], { ratio: 2, post: null }),
    );
    expect(ruleRow).toBe(",,,,,,,,,,,,,,any tripleS,2,");
    expect(entryRow!.endsWith(",2,")).toBe(true);
    expect(lines(listCsv([], [rule], { ratio: 2, post: null }))[1]!.endsWith(",3,")).toBe(true);
  });

  test("a rule's version is in its words, and its version column stays empty", () => {
    const [, rs, original] = lines(
      listCsv(
        [],
        [
          { ...rule, version: "reprint" },
          { ...rule, prio: ["JiWoo"], version: "original" },
        ],
        NO_RATIO,
      ),
    );
    expect(rs).toBe(",,,,,,,,,,,,,,any tripleS (RS),3,");
    expect(original).toBe(",,,,,,,,,,,,,,any tripleS (Original) (prio JiWoo),3,");
  });

  test("a list in a post that said its ratio falls back to none, never to the post's", () => {
    const own = [entry, { ...entry, ratio: 4 }, { ...entry, ratio: 1 }];
    const ratios = (says: PostSays, onTrade = true) =>
      lines(listCsv(own, [], { ratio: 2, post: { onTrade, says } }))
        .slice(1)
        .map((line) => line.split(",").at(-2));
    expect(ratios({ give: 3, get: 1 })).toEqual(["", "4", "1"]);
    expect(ratios("none")).toEqual(["", "4", ""]);
    expect(ratios(null)).toEqual(["2", "4", "1"]);
    expect(ratios({ give: 3, get: 1 }, false)).toEqual(["2", "4", "1"]);
  });

  test("version is filled where the owner has said it, and empty otherwise", () => {
    const [, original, reprint, unsaid, bound, ruleRow] = lines(
      listCsv(
        [
          { ...entry, version: "original" },
          { ...entry, version: "reprint" },
          entry,
          Object.assign({ reprint: true as const, tokenId: "4001" }, entry),
        ],
        [],
        NO_RATIO,
      ).concat("\n", lines(listCsv([], [rule], NO_RATIO))[1]!),
    );
    const versionOf = (line: string | undefined) => line!.split(",").at(-1);
    expect([original, reprint, unsaid, bound, ruleRow].map(versionOf)).toEqual([
      "original",
      "reprint",
      "",
      "",
      "",
    ]);
  });

  test("a note is escaped, a formula included", () => {
    const row = lines(listCsv([{ ...entry, price: 5, note: '=1+1, "hi"' }], [], NO_RATIO))[1];
    expect(row).toContain(`,5,false,"'=1+1, ""hi""",,`);
  });
});
