import { expect, test } from "bun:test";

import { hydrate, QueryClient, QueryObserver } from "@tanstack/react-query";

import { readAgainIfUnsettled } from "./cut-feed";

const queryKey = ["feed"];

function pageWith(promise: Promise<unknown>) {
  const queryClient = new QueryClient();
  const state = { ...new QueryClient().getQueryCache().build(queryClient, { queryKey }).state };
  hydrate(queryClient, {
    queries: [{ queryKey, queryHash: '["feed"]', state, promise, dehydratedAt: Date.now() }],
  });
  let reads = 0;
  const observer = new QueryObserver(queryClient, {
    queryKey,
    queryFn: () => `read ${++reads}`,
    staleTime: 60_000,
  });
  const close = observer.subscribe(() => {});
  return { queryClient, observer, close, reads: () => reads };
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
