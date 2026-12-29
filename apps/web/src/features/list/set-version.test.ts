import { describe, expect, test } from "bun:test";

import type { ObjektVersion } from "@repo/lib/reprint";

import { heldVersions, isHeld, versionTargets } from "./set-version";

const entry = (slug: string, version?: ObjektVersion) => ({ slug, version });
const objekt = (slug: string, season = "Atom01") => ({
  slug,
  artist: "triples" as const,
  season,
  onOffline: "online" as const,
});

describe("versionTargets", () => {
  test("two tiles of one collection are one, and a collection that can't be a reprint is left", () => {
    const jiwoo = objekt("a");
    const cream = objekt("b", "Cream02");
    expect(versionTargets([jiwoo, jiwoo, cream, cream])).toEqual({ slugs: ["a"], left: 1 });
  });
});

describe("heldVersions", () => {
  const held = (...entries: ReturnType<typeof entry>[]) =>
    heldVersions([...new Set(entries.map(({ slug }) => slug))], entries);

  test("one collection opens on what it holds", () => {
    expect(held(entry("a")).choice).toBe("any");
    expect(held(entry("a", "original")).choice).toBe("original");
    expect(held(entry("a", "reprint"), entry("a", "reprint")).choice).toBe("reprint");
  });

  test("Both is prefilled from the counts held", () => {
    const state = held(entry("a", "original"), entry("a", "reprint"), entry("a", "reprint"));
    expect(state).toEqual({ choice: "both", counts: { original: 1, reprint: 2 } });
  });

  test("a version not held starts at 1", () => {
    expect(held(entry("a", "reprint"), entry("a", "reprint")).counts).toEqual({
      original: 1,
      reprint: 2,
    });
  });

  test("Any beside an exact version is left out", () => {
    expect(held(entry("a"), entry("a", "reprint")).choice).toBe("reprint");
  });

  test("collections that differ open on nothing", () => {
    expect(held(entry("a"), entry("b", "reprint")).choice).toBeNull();
    const both = held(
      entry("a", "original"),
      entry("a", "reprint"),
      entry("b", "original"),
      entry("b", "reprint"),
      entry("b", "reprint"),
    );
    expect(both).toEqual({ choice: null, counts: { original: 1, reprint: 1 } });
  });

  test("collections alike open on it", () => {
    expect(held(entry("a", "original"), entry("b", "original")).choice).toBe("original");
  });
});

describe("isHeld", () => {
  const counts = { original: 1, reprint: 1 };

  test("only when every collection holds exactly that", () => {
    const entries = [entry("a", "reprint"), entry("b", "original")];
    expect(isHeld(["a"], entries, "reprint", counts)).toBe(true);
    expect(isHeld(["a", "b"], entries, "reprint", counts)).toBe(false);
  });

  test("Both goes by its counts", () => {
    const entries = [entry("a", "original"), entry("a", "reprint")];
    expect(isHeld(["a"], entries, "both", counts)).toBe(true);
    expect(isHeld(["a"], entries, "both", { original: 1, reprint: 2 })).toBe(false);
  });

  test("an Any row beside a version is still to be set", () => {
    expect(isHeld(["a"], [entry("a"), entry("a", "reprint")], "reprint", counts)).toBe(false);
  });
});
