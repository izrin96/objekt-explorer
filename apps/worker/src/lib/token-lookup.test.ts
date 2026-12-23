import { describe, expect, test } from "bun:test";

import { FetchError } from "ofetch";

import { heartbeat } from "./log";
import { countedLookup, showLookupZeros } from "./token-lookup";

function counter() {
  const counts: Record<string, number> = {};
  return {
    counts,
    count: (key: string, by = 1) => void (counts[key] = (counts[key] ?? 0) + by),
  };
}

function failWith(status: number) {
  return () => Promise.reject(Object.assign(new FetchError("failed"), { status }));
}

describe("countedLookup", () => {
  test("counts each lookup and says whose the token is", async () => {
    const beat = counter();
    expect(await countedLookup(async () => "a-1", "a-1", beat)).toBe("ours");
    expect(await countedLookup(async () => "b-1", "a-1", beat)).toBe("foreign");
    expect(beat.counts).toEqual({ "Cosmo lookups": 2 });
  });

  test("counts a 404 as a lookup and as not found", async () => {
    const beat = counter();
    expect(await countedLookup(failWith(404), "a-1", beat)).toBe("not found");
    expect(beat.counts).toEqual({ "Cosmo lookups": 1, "not found": 1 });
  });

  test("shows in the hourly line, zeros included", async () => {
    const lines: string[] = [];
    const beat = heartbeat({ info: (line: unknown) => void lines.push(String(line)) });
    showLookupZeros(beat);
    await countedLookup(async () => "a-1", "a-1", beat);
    beat.flush(Date.now() + 61 * 60 * 1000);
    expect(lines).toEqual(["last 61 min: Cosmo lookups 1, not found 0"]);
  });

  test("counts a failed lookup and passes the error on", async () => {
    const beat = counter();
    await expect(countedLookup(failWith(500), "a-1", beat)).rejects.toThrow("failed");
    await expect(
      countedLookup(() => Promise.reject(new Error("bad")), "a-1", beat),
    ).rejects.toThrow("bad");
    expect(beat.counts).toEqual({ "Cosmo lookups": 2 });
  });
});
