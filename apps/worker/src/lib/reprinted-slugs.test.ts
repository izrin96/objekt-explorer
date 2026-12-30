import { describe, expect, test } from "bun:test";

import { REPRINTED_SLUGS_TTL_SECONDS } from "@repo/api/lib/reprinted-slugs";

import { dialogNeedsRead, reprintedForRun } from "./reprinted-slugs";

function run(read: () => Promise<string[]>, keep?: () => Promise<unknown>) {
  const seen = { reads: 0, kept: [] as string[][], warned: 0 };
  const reprinted = reprintedForRun({
    read: () => {
      seen.reads += 1;
      return read();
    },
    keep: async (slugs) => {
      await keep?.();
      seen.kept.push(slugs);
    },
    warn: () => {
      seen.warned += 1;
    },
  });
  return { seen, reprinted };
}

describe("reprintedForRun", () => {
  test("reads and keeps the set once, however many RS rules ask", async () => {
    const { seen, reprinted } = run(async () => ["a", "b"]);
    const sets = await Promise.all([reprinted(), reprinted(), reprinted()]);
    expect(sets).toEqual([new Set(["a", "b"]), new Set(["a", "b"]), new Set(["a", "b"])]);
    expect(seen).toEqual({ reads: 1, kept: [["a", "b"]], warned: 0 });
  });

  test("a run with no RS rule reads nothing", () => {
    expect(run(async () => ["a"]).seen.reads).toBe(0);
  });

  test("a failed read gives no set, keeps nothing and is not tried again", async () => {
    const { seen, reprinted } = run(() => Promise.reject(new Error("timeout")));
    expect(await reprinted()).toBeNull();
    expect(await reprinted()).toBeNull();
    expect(seen).toEqual({ reads: 1, kept: [], warned: 1 });
  });

  test("an empty read gives no set and leaves the kept one", async () => {
    const { seen, reprinted } = run(async () => []);
    expect(await reprinted()).toBeNull();
    expect(seen).toEqual({ reads: 1, kept: [], warned: 1 });
  });

  test("a set that could not be kept still serves the run", async () => {
    const { reprinted } = run(
      async () => ["a"],
      () => Promise.reject(new Error("redis")),
    );
    expect(await reprinted()).toEqual(new Set(["a"]));
  });
});

test("with no RS rule the set is read when it is gone or over an hour old", () => {
  expect(dialogNeedsRead(-2)).toBe(true);
  expect(dialogNeedsRead(REPRINTED_SLUGS_TTL_SECONDS)).toBe(false);
  expect(dialogNeedsRead(REPRINTED_SLUGS_TTL_SECONDS - 3599)).toBe(false);
  expect(dialogNeedsRead(REPRINTED_SLUGS_TTL_SECONDS - 3601)).toBe(true);
});
