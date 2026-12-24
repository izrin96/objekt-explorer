import { describe, expect, test } from "bun:test";

import { limiter } from "./limiter";

describe("limiter", () => {
  test("two callers with 100 calls never have more than 20 in flight", async () => {
    const run = limiter(20);
    let inFlight = 0;
    let most = 0;
    const call = async (value: number) => {
      most = Math.max(most, ++inFlight);
      await Bun.sleep(1);
      inFlight--;
      return value;
    };
    const caller = (from: number) =>
      Promise.all(Array.from({ length: 50 }, (_, i) => run(() => call(from + i))));
    const [first, second] = await Promise.all([caller(0), caller(50)]);
    expect(most).toBe(20);
    expect([...first, ...second]).toEqual(Array.from({ length: 100 }, (_, i) => i));
  });

  test("a failed call frees its slot", async () => {
    const run = limiter(1);
    const failed = run(() => Promise.reject(new Error("bad")));
    const next = run(async () => "ok");
    await expect(failed).rejects.toThrow("bad");
    expect(await next).toBe("ok");
    expect(await run(async () => "again")).toBe("again");
  });
});
