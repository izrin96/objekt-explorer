import { describe, expect, test } from "bun:test";

import { QueryClient, QueryObserver } from "@tanstack/react-query";

import { liveText, stillReading } from "./live-text";

const ASKS = "They ask for 2 of yours. Add 2 more, or pay a top-up.";
const EXPIRES = "Expires in 7 days.";

describe("liveText", () => {
  const start = { get: 0, give: 0, needs: "Add at least one objekt." };

  test("a pick tells the counts and what Send now needs", () => {
    expect(liveText(start, { get: 1, give: 0, needs: ASKS })).toBe(
      `You get 1, you give 0. ${ASKS}`,
    );
  });

  test("several changes are told as where they ended", () => {
    expect(liveText({ get: 1, give: 0, needs: ASKS }, { get: 1, give: 2, needs: EXPIRES })).toBe(
      `You get 1, you give 2. ${EXPIRES}`,
    );
  });

  test("what Send needs is left out while it stays the same", () => {
    const before = { get: 1, give: 2, needs: EXPIRES };
    expect(liveText(before, { ...before, give: 3 })).toBe("You get 1, you give 3.");
  });

  test("money or a note tells only what Send now needs", () => {
    const before = { get: 1, give: 0, needs: ASKS };
    expect(liveText(before, { ...before, needs: EXPIRES })).toBe(EXPIRES);
    expect(liveText(before, { ...before })).toBeNull();
  });
});

describe("stillReading", () => {
  const loading = { isLoading: true };
  const done = { isLoading: false };
  const settled = { reads: [done, done], waiting: false, prices: false };

  test("any read under way, or a purchase's prices, keeps the status silent", () => {
    expect(stillReading({ ...settled, reads: [loading, done] })).toBe(true);
    expect(stillReading({ ...settled, reads: [done, loading] })).toBe(true);
    expect(stillReading({ ...settled, waiting: true })).toBe(true);
    expect(stillReading({ ...settled, prices: true })).toBe(true);
    expect(stillReading(settled)).toBe(false);
  });

  test("a read that is off or failed for good does not", async () => {
    const client = new QueryClient();
    const observe = (options: { enabled?: boolean; fails?: boolean }) =>
      new QueryObserver(client, {
        queryKey: [options],
        queryFn: () => (options.fails ? Promise.reject(new Error("no")) : Promise.resolve(1)),
        enabled: options.enabled,
        retry: false,
      });
    const off = observe({ enabled: false });
    const failing = observe({ fails: true });
    expect(stillReading({ ...settled, reads: [off.getCurrentResult()] })).toBe(false);
    const { promise, resolve } = Promise.withResolvers<void>();
    const stop = failing.subscribe((result) => result.isError && resolve());
    expect(stillReading({ ...settled, reads: [failing.getCurrentResult()] })).toBe(true);
    await promise;
    stop();
    expect(stillReading({ ...settled, reads: [failing.getCurrentResult()] })).toBe(false);
  });
});
