import { expect, test } from "bun:test";

import { sharedPromises } from "./shared-promises";

test("each key is loaded once", async () => {
  const share = sharedPromises<string, string>();
  const loaded: string[] = [];
  const load = (key: string) =>
    share(key, async () => {
      loaded.push(key);
      return key.toUpperCase();
    });
  expect(await Promise.all([load("a"), load("b"), load("a")])).toEqual(["A", "B", "A"]);
  expect(await load("a")).toBe("A");
  expect(loaded).toEqual(["a", "b"]);
});

test("a rejection nobody awaits yet is not unhandled, and still reaches every caller", async () => {
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);
  process.on("unhandledRejection", onUnhandled);
  try {
    const share = sharedPromises<string, string>();
    const load = () => share("a", () => Promise.reject(new Error("down")));
    const first = load();
    await Bun.sleep(5);
    expect(unhandled).toEqual([]);
    await expect(first).rejects.toThrow("down");
    await expect(load()).rejects.toThrow("down");
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
});
