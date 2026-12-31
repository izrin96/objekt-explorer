import { describe, expect, test } from "bun:test";

import {
  expandRule,
  type ListRuleDef,
  listRuleInputSchema,
  type RuleCollection,
  ruleDef,
  ruleHasEditions,
  ruleIdInputSchema,
  ruleLabel,
  ruleParts,
  updateRuleInputSchema,
  ruleLine,
  ruleProblem,
  ruleObjektsInputSchema,
} from "./list-rule";

const MEMBERS = ["Lynn", "YooYeon", "NaKyoung", "Nien"];

const slugsOf = (rule: ListRuleDef, collections: RuleCollection[], held = new Set<string>()) =>
  expandRule(rule, collections, held).wants.map((want) => want.slug);

function cols(season: string, no: string, cls: string, members = MEMBERS): RuleCollection[] {
  return members.map((member) => ({
    slug: `${season}-${member}-${no}`.toLowerCase(),
    artist: "triples",
    season,
    collectionNo: no,
    class: cls,
    member,
    onOffline: "online" as const,
  }));
}

const CREAM = [
  ...cols("Cream02", "366Z", "Double"),
  ...cols("Cream02", "366A", "Double").map((c) =>
    Object.assign(c, { slug: `${c.slug}-a`, onOffline: "offline" as const }),
  ),
  ...cols("Cream02", "101Z", "First"),
  ...cols("Cream02", "117Z", "First"),
  ...cols("Cream02", "120Z", "First"),
  ...cols("Binary02", "117Z", "First"),
];

const parse = (input: unknown) => ruleDef(listRuleInputSchema.parse(input));

const anyCc366 = parse({
  kind: "collection",
  artist: "triples",
  season: "Cream02",
  collectionNo: "366Z",
  prio: ["YooYeon", "NaKyoung"],
});

const third = parse({
  kind: "set",
  artist: "triples",
  season: "Cream02",
  class: "First",
  editions: [3],
});

describe("expandRule", () => {
  test("any member of a collection wants every member, online only, whatever the prio", () => {
    const out = expandRule(anyCc366, CREAM, new Set());
    expect(out.wants.map((w) => w.slug)).toEqual(
      cols("Cream02", "366Z", "Double").map((c) => c.slug),
    );
    expect(out).toMatchObject({ covers: 4, owned: 0, canMatch: 4 });
  });

  test("class, season and edition picks that edition of that season", () => {
    expect(slugsOf(third, CREAM)).toEqual([
      ...cols("Cream02", "117Z", "First").map((c) => c.slug),
      ...cols("Cream02", "120Z", "First").map((c) => c.slug),
    ]);
  });

  test("any edition and any season widen the set", () => {
    const anyEdition = parse({ ...third, editions: [] });
    expect(expandRule(anyEdition, CREAM, new Set()).covers).toBe(12);
    const anySeason = parse({ ...third, season: null });
    expect(expandRule(anySeason, CREAM, new Set()).covers).toBe(12);
  });

  test("chosen members narrow a set", () => {
    const rule = parse({ ...third, members: ["Lynn", "Nien"] });
    expect(slugsOf(rule, CREAM)).toEqual([
      "cream02-lynn-117z",
      "cream02-nien-117z",
      "cream02-lynn-120z",
      "cream02-nien-120z",
    ]);
  });

  test("skip owned drops held slugs but still counts them", () => {
    const held = new Set(["cream02-lynn-366z", "cream02-nien-366z"]);
    const out = expandRule(anyCc366, CREAM, held);
    expect(out.wants.map((w) => w.slug)).toEqual(["cream02-yooyeon-366z", "cream02-nakyoung-366z"]);
    expect(out).toMatchObject({ covers: 4, owned: 2, canMatch: 2 });
  });

  test("skip owned off wants held slugs too", () => {
    const rule: ListRuleDef = { ...anyCc366, skipOwned: false };
    const out = expandRule(rule, CREAM, new Set(["cream02-lynn-366z"]));
    expect(out).toMatchObject({ covers: 4, owned: 1, canMatch: 4 });
  });
});

describe("ruleProblem", () => {
  test("a rule that describes no collection says so, whatever skip owned is", () => {
    const typo = parse({
      kind: "collection",
      artist: "triples",
      season: "Cream02",
      collectionNo: "999Z",
    });
    expect(ruleProblem(typo, expandRule(typo, CREAM, new Set()))).toBe("no_collections");
    const off: ListRuleDef = { ...typo, skipOwned: false };
    expect(ruleProblem(off, expandRule(off, CREAM, new Set()))).toBe("no_collections");
  });

  test("nothing to match only while skip owned is on", () => {
    const held = new Set(cols("Cream02", "366Z", "Double").map((c) => c.slug));
    expect(ruleProblem(anyCc366, expandRule(anyCc366, CREAM, held))).toBe("nothing_to_match");
    const off: ListRuleDef = { ...anyCc366, skipOwned: false };
    expect(ruleProblem(off, expandRule(off, CREAM, held))).toBeNull();
  });
});

describe("any class", () => {
  const everything = parse({ kind: "set", artist: "triples", season: null, class: null });

  test("an artist-only rule wants every online collection of that artist", () => {
    const out = expandRule(everything, CREAM, new Set());
    expect(out.covers).toBe(CREAM.filter((c) => c.onOffline === "online").length);
  });

  test("any class keeps the season and members", () => {
    const rule = parse({ ...everything, season: "Binary02", members: ["Lynn"] });
    expect(slugsOf(rule, CREAM)).toEqual(["binary02-lynn-117z"]);
  });

  test("an older tab's class still parses, and any class takes no edition", () => {
    expect(parse({ ...everything, class: "First" }).class).toBe("First");
    expect(parse({ ...everything, editions: [3] }).editions).toEqual([]);
  });

  test("labels and export lines name the artist", () => {
    expect(ruleLabel(everything)).toBe("tripleS · any season · any class · any member");
    expect(ruleLine(everything)).toBe("any tripleS");
    expect(ruleLine(parse({ ...everything, season: "Cream02", members: ["Lynn"] }))).toBe(
      "Lynn tripleS Cream02",
    );
  });
});

describe("labels", () => {
  test("the UI writes the artist as the site does, the share and export lines do not", () => {
    const artms = parse({ kind: "set", artist: "artms", season: null, class: null });
    const title = (artist: string) => (artist === "artms" ? "ARTMS" : undefined);
    const words = { anyMember: "any member", anySeason: "any season", anyClass: "any class" };
    expect(ruleLabel(artms)).toBe("artms · any season · any class · any member");
    expect(ruleLabel(artms, { ...words, artistTitle: title })).toBe(
      "ARTMS · any season · any class · any member",
    );
    const triples = parse({ kind: "set", artist: "triples", season: null, class: null });
    expect(ruleLabel(triples, { ...words, artistTitle: title })).toBe(
      "tripleS · any season · any class · any member",
    );
    expect(ruleLine(artms)).toBe("any artms");
  });

  test("strip labels", () => {
    expect(ruleLabel(anyCc366)).toBe("tripleS · CC366 · any member");
    expect(ruleLabel(third)).toBe("tripleS · Cream02 · FCO · 3rd · any member");
    expect(ruleLabel(parse({ ...third, members: ["Lynn"], editions: [1, 2] }))).toBe(
      "tripleS · Cream02 · FCO · 1st/2nd · Lynn",
    );
  });

  test("the parts a post names a rule by", () => {
    const set = { kind: "set", artist: "triples", season: null, class: null };
    const parts = (def: ListRuleDef) => {
      const { artist, members, title } = ruleParts(def);
      return [artist, members, title];
    };
    expect(parts(anyCc366)).toEqual(["tripleS", [], "CC366"]);
    expect(parts(third)).toEqual(["tripleS", [], "Cream02 FCO 3rd"]);
    expect(parts(parse(set))).toEqual(["tripleS", [], ""]);
    expect(parts(parse({ ...set, class: "Double" }))).toEqual(["tripleS", [], "DCO"]);
    expect(parts(parse({ ...third, members: ["Lynn"] }))).toEqual([
      "tripleS",
      ["Lynn"],
      "Cream02 FCO 3rd",
    ]);
  });

  test("export lines", () => {
    expect(ruleLine(anyCc366)).toBe("any CC366 (prio YooYeon, NaKyoung)");
    expect(ruleLine(third)).toBe("any Cream02 FCO 3rd");
    expect(ruleLine(parse({ ...third, season: null }))).toBe("any FCO 3rd, any season");
    expect(ruleLine(parse({ ...third, season: null, members: ["Lynn"] }))).toBe(
      "Lynn FCO 3rd, any season",
    );
  });

  test("a collection rule keeps no members and a set rule no prio", () => {
    const rule = parse({ ...third, prio: ["Lynn"] });
    expect(rule.prio).toEqual([]);
    expect(anyCc366.members).toEqual([]);
  });
});

describe("editions", () => {
  test("First, Special and Motion have them, except on idntt", () => {
    expect(ruleHasEditions("triples", "First")).toBe(true);
    expect(ruleHasEditions("artms", "Motion")).toBe(true);
    expect(ruleHasEditions("triples", "Double")).toBe(false);
    expect(ruleHasEditions("idntt", "First")).toBe(false);
    expect(ruleHasEditions("idntt", "Special")).toBe(false);
  });

  test("a rule keeps only editions its class can have", () => {
    const set = { kind: "set", season: "Cream02", class: "First", editions: [3, 1, 3] };
    expect(parse({ ...set, artist: "triples" }).editions).toEqual([1, 3]);
    expect(parse({ ...set, artist: "idntt" }).editions).toEqual([]);
    expect(parse({ ...set, artist: "triples", class: "Double" }).editions).toEqual([]);
  });
});

describe("ruleIdInputSchema", () => {
  test("takes the number /rpc sends and the string a path carries", () => {
    expect(ruleIdInputSchema.parse({ slug: "s", ruleId: 7 })).toEqual({ slug: "s", ruleId: 7 });
    expect(ruleIdInputSchema.parse({ slug: "s", ruleId: "7" })).toEqual({ slug: "s", ruleId: 7 });
  });

  test("refuses a rule id that is not a positive integer", () => {
    expect(ruleIdInputSchema.safeParse({ slug: "s", ruleId: "x" }).success).toBe(false);
    expect(ruleIdInputSchema.safeParse({ slug: "s", ruleId: "0" }).success).toBe(false);
  });
});

describe("rule ratio", () => {
  const rule = { kind: "collection", artist: "triples", season: "Cream02", collectionNo: "366Z" };

  test("an update without ratio keeps the stored one", () => {
    const parsed = updateRuleInputSchema.parse({ slug: "s", ruleId: 1, rule });
    expect(parsed.ratio).toBeUndefined();
    expect("ratio" in parsed).toBe(false);
  });

  test("null clears it, 1 to 99 set it, anything else is refused", () => {
    expect(updateRuleInputSchema.parse({ slug: "s", ruleId: 1, rule, ratio: null }).ratio).toBe(
      null,
    );
    expect(updateRuleInputSchema.parse({ slug: "s", ruleId: 1, rule, ratio: 99 }).ratio).toBe(99);
    for (const ratio of [0, 100, 2.5]) {
      expect(updateRuleInputSchema.safeParse({ slug: "s", ruleId: 1, rule, ratio }).success).toBe(
        false,
      );
    }
  });

  test("never enters the definition", () => {
    const parsed = updateRuleInputSchema.parse({ slug: "s", ruleId: 1, rule, ratio: 2 });
    expect("ratio" in ruleDef(parsed.rule)).toBe(false);
  });
});

describe("ruleObjektsInputSchema", () => {
  test("a tab from before paging sends no cursor: the first page", () => {
    expect(ruleObjektsInputSchema.parse({ slug: "wants", ruleId: 4 })).toEqual({
      slug: "wants",
      ruleId: 4,
    });
  });

  test("a query string's cursor is a number, and an empty one is refused", () => {
    expect(ruleObjektsInputSchema.parse({ slug: "wants", ruleId: "4", cursor: "500" })).toEqual({
      slug: "wants",
      ruleId: 4,
      cursor: 500,
    });
    expect(ruleObjektsInputSchema.safeParse({ slug: "wants", ruleId: 4, cursor: "" }).success).toBe(
      false,
    );
  });
});

describe("rule version", () => {
  const BINARY = cols("Binary01", "107Z", "First", ["JiWoo"]);
  const BOTH = [...BINARY, ...cols("Cream02", "107Z", "First", ["JiWoo"])];
  const ask = (season: string | null, version?: string | null) => ({
    kind: "set",
    artist: "triples",
    season,
    class: "First",
    version,
  });
  const versions = (season: string | null, version?: string | null) =>
    expandRule(parse(ask(season, version)), BOTH, new Set()).wants.map((w) => [w.slug, w.version]);
  const binary = "binary01-jiwoo-107z";
  const cream = "cream02-jiwoo-107z";

  test("Any asks for no version", () => {
    expect(versions("Binary01", null)).toEqual([[binary, null]]);
    expect(versions("Cream02", null)).toEqual([[cream, null]]);
    expect(versions(null, null)).toEqual([
      [binary, null],
      [cream, null],
    ]);
  });

  test("Original asks Any of a collection that can't be a reprint", () => {
    expect(versions("Binary01", "original")).toEqual([[binary, "original"]]);
    expect(versions("Cream02", "original")).toEqual([[cream, null]]);
    expect(versions(null, "original")).toEqual([
      [binary, "original"],
      [cream, null],
    ]);
  });

  test("RS asks for the reprint, and is dropped where there are none", () => {
    expect(versions("Binary01", "reprint")).toEqual([[binary, "reprint"]]);
    expect(versions("Cream02", "reprint")).toEqual([[cream, null]]);
    expect(parse(ask("Cream02", "reprint")).version).toBeNull();
    expect(parse(ask(null, "reprint")).version).toBe("reprint");
    expect(parse({ ...ask(null, "reprint"), artist: "idntt" }).version).toBeNull();
  });

  test("an input with no version adds Any and keeps an updated rule's", () => {
    const input = listRuleInputSchema.parse(ask("Binary01"));
    expect(ruleDef(input).version).toBeNull();
    expect(ruleDef(input, "reprint").version).toBe("reprint");
    expect(ruleDef({ ...input, version: null }, "reprint").version).toBeNull();
    const moved = listRuleInputSchema.parse(ask("Cream02"));
    expect(ruleDef(moved, "reprint").version).toBeNull();
  });

  test("the full wording ends in the version", () => {
    expect(ruleLabel(parse(ask("Binary01", "reprint")))).toBe(
      "tripleS · Binary01 · FCO · any member · RS",
    );
    const b107 = {
      kind: "collection",
      artist: "triples",
      season: "Binary01",
      collectionNo: "107Z",
    };
    expect(ruleLabel(parse({ ...b107, version: "original" }))).toBe(
      "tripleS · B107 · any member · Original",
    );
  });

  test("an export line carries it before the prio", () => {
    expect(ruleLine(parse(ask("Binary01", "reprint")))).toBe("any Binary01 FCO (RS)");
    const b107 = {
      kind: "collection",
      artist: "triples",
      season: "Binary01",
      collectionNo: "107Z",
    };
    expect(ruleLine(parse({ ...b107, prio: ["JiWoo"], version: "original" }))).toBe(
      "any B107 (Original) (prio JiWoo)",
    );
    expect(ruleLine(parse(ask("Binary01")))).toBe("any Binary01 FCO");
  });
});
