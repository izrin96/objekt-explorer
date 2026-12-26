import { describe, expect, test } from "bun:test";

import { createImageCache, ImageCacheBusyError } from "./image-cache";

const options = {
  ttlMs: 1000,
  maxEntries: 2,
  missing: { ttlMs: 100, maxEntries: 2 },
  concurrency: 1,
  maxWaiting: 1,
  deadlineMs: 5000,
  abandonMs: 10_000,
};

function counted(value: string | null) {
  const build = async () => {
    build.calls += 1;
    return value;
  };
  build.calls = 0;
  return build;
}

describe("createImageCache", () => {
  test("requests for one image at once share one build", async () => {
    const read = createImageCache<string>(options);
    const build = counted("png");
    expect(await Promise.all([read("a", build), read("a", build), read("a", build)])).toEqual([
      "png",
      "png",
      "png",
    ]);
    expect(build.calls).toBe(1);
  });

  test("an image is kept until its time is up", async () => {
    let clock = 0;
    const read = createImageCache<string>({ ...options, now: () => clock });
    const build = counted("png");
    await read("a", build);
    clock = 999;
    await read("a", build);
    expect(build.calls).toBe(1);
    clock = 1000;
    await read("a", build);
    expect(build.calls).toBe(2);
  });

  test("the least recently read image leaves when full", async () => {
    const read = createImageCache<string>(options);
    const [a, b, c] = [counted("a"), counted("b"), counted("c")];
    await read("a", a);
    await read("b", b);
    await read("a", a);
    await read("c", c);
    await read("a", a);
    await read("b", b);
    expect([a.calls, b.calls, c.calls]).toEqual([1, 2, 1]);
  });

  test("a missing card is remembered for a shorter while", async () => {
    let clock = 0;
    const read = createImageCache<string>({ ...options, now: () => clock });
    const missing = counted(null);
    expect(await read("a", missing)).toBeNull();
    clock = 99;
    expect(await read("a", missing)).toBeNull();
    expect(missing.calls).toBe(1);
    clock = 100;
    expect(await read("a", counted("png"))).toBe("png");
  });

  test("missing cards are bounded, and push out no image", async () => {
    const read = createImageCache<string>(options);
    const [image, first] = [counted("png"), counted(null)];
    await read("image", image);
    await read("first", first);
    for (const key of ["b", "c"]) await read(key, counted(null));
    await read("image", image);
    await read("first", first);
    expect([image.calls, first.calls]).toEqual([1, 2]);
  });

  test("a failure is asked for again", async () => {
    const read = createImageCache<string>(options);
    const failing = () => Promise.reject(new Error("broken"));
    await expect(read("b", failing)).rejects.toThrow("broken");
    expect(await read("b", counted("png"))).toBe("png");
  });

  test("builds past the limit wait, and past the queue are refused", async () => {
    const read = createImageCache<string>(options);
    const first = Promise.withResolvers<string>();
    const second = counted("b");
    const running = read("a", () => first.promise);
    const waiting = read("b", second);
    await expect(read("c", counted("c"))).rejects.toBeInstanceOf(ImageCacheBusyError);
    expect(second.calls).toBe(0);
    first.resolve("a");
    expect(await Promise.all([running, waiting])).toEqual(["a", "b"]);
    expect(await read("c", counted("c"))).toBe("c");
  });

  test("a build past its deadline fails, and keeps its place until it ends", async () => {
    const read = createImageCache<string>({ ...options, deadlineMs: 5 });
    const slow = Promise.withResolvers<string>();
    const again = counted("again");
    const next = counted("b");
    await expect(read("a", () => slow.promise)).rejects.toThrow("not built in 5 ms");
    await expect(read("a", again)).rejects.toThrow("not built in 5 ms");
    await expect(read("b", next)).rejects.toThrow("not built in 5 ms");
    expect(next.calls).toBe(0);

    slow.resolve("late");
    await Bun.sleep(1);
    expect(await read("b", next)).toBe("b");
    expect(next.calls).toBe(1);
    expect(await read("a", again)).toBe("late");
    expect(again.calls).toBe(0);
  });

  test("the wait for a place counts towards the deadline", async () => {
    const read = createImageCache<string>({ ...options, deadlineMs: 5 });
    const behind = counted("b");
    const both = await Promise.allSettled([
      read("a", () => new Promise(() => {})),
      read("b", behind),
    ]);
    expect(both.map(({ status }) => status)).toEqual(["rejected", "rejected"]);
    expect(behind.calls).toBe(0);
  });

  test("a build that never ends gives its place back in the end", async () => {
    const read = createImageCache<string>({ ...options, deadlineMs: 5, abandonMs: 20 });
    await expect(read("a", () => new Promise(() => {}))).rejects.toThrow("not built in 5 ms");
    await Bun.sleep(40);
    expect(await read("b", counted("b"))).toBe("b");
    expect(await read("a", counted("a"))).toBe("a");
  });
});
