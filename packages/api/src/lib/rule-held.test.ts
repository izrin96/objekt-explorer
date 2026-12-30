import { describe, expect, test } from "bun:test";

import {
  expandRule,
  listRuleInputSchema,
  type RuleCollection,
  ruleDef,
} from "../schemas/list-rule";
import { type HeldCopies, heldInVersion } from "./rule-held";

const collection = (season: string): RuleCollection => ({
  slug: `${season}-jiwoo-107z`.toLowerCase(),
  artist: "triples",
  season,
  collectionNo: "107Z",
  class: "First",
  member: "JiWoo",
  onOffline: "online",
});
const DESCRIBED = [collection("Binary01"), collection("Cream02")];
const BINARY = "binary01-jiwoo-107z";
const CREAM = "cream02-jiwoo-107z";

const SINCE = 1_000_000;
const original: HeldCopies = { slug: BINARY, reprint: false, mintedAt: SINCE - 1 };
const reprint: HeldCopies = { slug: BINARY, reprint: true, mintedAt: SINCE + 1 };
const tooNew: HeldCopies = { slug: BINARY, reprint: false, mintedAt: SINCE };
const cream: HeldCopies = { slug: CREAM, reprint: false, mintedAt: SINCE };

const heldBy = (version: "original" | "reprint" | null, held: HeldCopies[]) => [
  ...heldInVersion(version, DESCRIBED, held, SINCE),
];

describe("heldInVersion", () => {
  test("an owner of the original only", () => {
    expect(heldBy("original", [original])).toEqual([BINARY]);
    expect(heldBy("reprint", [original])).toEqual([]);
    expect(heldBy(null, [original])).toEqual([BINARY]);
  });

  test("an owner of the RS only", () => {
    expect(heldBy("original", [reprint])).toEqual([]);
    expect(heldBy("reprint", [reprint])).toEqual([BINARY]);
    expect(heldBy(null, [reprint])).toEqual([BINARY]);
  });

  test("an owner of both", () => {
    expect(heldBy("original", [reprint, original])).toEqual([BINARY]);
    expect(heldBy("reprint", [reprint, original])).toEqual([BINARY]);
  });

  test("a copy too new to be marked is neither version", () => {
    expect(heldBy("original", [tooNew])).toEqual([]);
    expect(heldBy("reprint", [tooNew])).toEqual([]);
    expect(heldBy(null, [tooNew])).toEqual([BINARY]);
  });

  test("an Original rule counts any copy of what can't be a reprint", () => {
    expect(heldBy("original", [cream])).toEqual([CREAM]);
  });

  test("Skip ones I own leaves an RS rule wanting what is held as an original", () => {
    const rule = ruleDef(
      listRuleInputSchema.parse({
        kind: "set",
        artist: "triples",
        season: "Binary01",
        class: "First",
        version: "reprint",
      }),
    );
    const wants = (held: HeldCopies[]) =>
      expandRule(rule, DESCRIBED, heldInVersion(rule.version, DESCRIBED, held, SINCE)).wants;
    expect(wants([original])).toEqual([{ slug: BINARY, version: "reprint" }]);
    expect(wants([original, reprint])).toEqual([]);
  });
});
