import { describe, expect, test } from "bun:test";

import type { RuleWant } from "../schemas/list-rule";
import { ruleEntryDiff } from "./rule-entries";

type Version = RuleWant["version"];

const rows = (...pairs: [number, string | null, Version?][]) =>
  pairs.map(([id, slug, version = null]) => ({ id, slug, version }));
const wants = (...slugs: string[]) => slugs.map((slug) => ({ slug, version: null }));

describe("ruleEntryDiff", () => {
  test("keeps rows still wanted, deletes the rest and inserts what is missing", () => {
    expect(ruleEntryDiff(rows([1, "a"], [2, "b"]), wants("b", "c"))).toEqual({
      stale: [1],
      missing: wants("c"),
      changed: [],
    });
  });

  test("an unchanged rule writes nothing, so every id survives", () => {
    const current = rows([1, "a", "reprint"], [2, "b"]);
    const same = current.map(({ slug, version }) => ({ slug: slug!, version }));
    expect(ruleEntryDiff(current, same)).toEqual({ stale: [], missing: [], changed: [] });
  });

  test("a change of version updates the rows and keeps every id", () => {
    const next: RuleWant[] = [
      { slug: "a", version: "reprint" },
      { slug: "b", version: "reprint" },
    ];
    expect(ruleEntryDiff(rows([1, "a"], [2, "b", "original"]), next)).toEqual({
      stale: [],
      missing: [],
      changed: [
        { id: 1, version: "reprint" },
        { id: 2, version: "reprint" },
      ],
    });
    expect(ruleEntryDiff(rows([1, "a", "reprint"]), wants("a"))).toEqual({
      stale: [],
      missing: [],
      changed: [{ id: 1, version: null }],
    });
  });

  test("a new rule inserts each slug once, in its version", () => {
    const rs: RuleWant = { slug: "a", version: "reprint" };
    expect(ruleEntryDiff([], [rs, ...wants("b"), rs])).toEqual({
      stale: [],
      missing: [rs, ...wants("b")],
      changed: [],
    });
  });

  test("a rule that now wants nothing deletes every row", () => {
    expect(ruleEntryDiff(rows([1, "a"], [2, "b"]), [])).toEqual({
      stale: [1, 2],
      missing: [],
      changed: [],
    });
  });

  test("a row with no slug is always deleted", () => {
    expect(ruleEntryDiff(rows([1, null], [2, "a"]), wants("a"))).toEqual({
      stale: [1],
      missing: [],
      changed: [],
    });
  });
});
