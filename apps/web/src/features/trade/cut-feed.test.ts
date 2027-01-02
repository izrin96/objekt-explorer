import { expect, test } from "bun:test";

import { hydrate, QueryClient, QueryObserver } from "@tanstack/react-query";

import { readAgainIfUnsettled } from "./cut-feed";

const queryKey = ["feed"];

function pageWith(promise: Promise<unknown>, readMs = 0) {
  const queryClient = new QueryClient();
  const state = { ...new QueryClient().getQueryCache().build(queryClient, { queryKey }).state };
  hydrate(queryClient, {
    queries: [{ queryKey, queryHash: '["feed"]', state, promise, dehydratedAt: Date.now() }],
  });
  let reads = 0;
  const open = () => {
    const observer = new QueryObserver(queryClient, {
      queryKey,
      queryFn: async () => {
        const read = `read ${++reads}`;
        await Bun.sleep(readMs);
        return read;
      },
      retry: false,
      staleTime: 60_000,
    });
    return { observer, close: observer.subscribe(() => {}) };
  };
  return { queryClient, open, ...open(), reads: () => reads };
}

test("a streamed read that never settles is read again, once", async () => {
  const page = pageWith(new Promise(() => {}));
  expect(page.reads()).toBe(0);
  await readAgainIfUnsettled(page.queryClient, queryKey);
  expect(page.observer.getCurrentResult().data).toBe("read 1");
  expect(page.reads()).toBe(1);
  page.close();
});

test("a streamed read that arrived is left alone", async () => {
  const page = pageWith(Promise.resolve("streamed"));
  await Bun.sleep(5);
  await readAgainIfUnsettled(page.queryClient, queryKey);
  expect(page.observer.getCurrentResult().data).toBe("streamed");
  expect(page.reads()).toBe(0);
  page.close();
});

test("a viewer who left reads it on coming back, and not before", async () => {
  const page = pageWith(new Promise(() => {}));
  page.close();
  await readAgainIfUnsettled(page.queryClient, queryKey);
  expect(page.reads()).toBe(0);
  const back = page.open();
  await Bun.sleep(5);
  expect(back.observer.getCurrentResult().data).toBe("read 1");
  back.close();
});

test("the page's own read after a failed one is left to finish", async () => {
  const page = pageWith(Promise.reject(new Error("refused")), 20);
  await Bun.sleep(5);
  expect(page.observer.getCurrentResult().status).toBe("error");
  const retry = page.observer.refetch();
  await readAgainIfUnsettled(page.queryClient, queryKey);
  expect((await retry).data).toBe("read 1");
  expect(page.reads()).toBe(1);
  page.close();
});
