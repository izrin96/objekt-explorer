import { OFFER_VIEWS_LIMIT } from "@repo/api/schemas/offer";
import { type QueryClient, type QueryKey, noop } from "@tanstack/react-query";

import { appendLiveMessage, type ChatMessageEvent } from "./live-message";
import {
  appendToThread,
  catchUpDelay,
  liveOfferIds,
  markUnsent,
  newestId,
  patchOffers,
  type ThreadData,
  type ThreadPage,
  unsentIds,
} from "./thread-cache";

type OfferViews = Parameters<typeof patchOffers>[1];

export type ThreadSyncPort = {
  threadKey: (id: number) => QueryKey;
  threadsKey: QueryKey;
  readThread: (input: { id: number; after?: number }) => Promise<ThreadPage | null>;
  readOffers: (ids: number[]) => Promise<OfferViews | null>;
  waitToRetry: (ms: number) => Promise<void>;
  unsent: (ids: ReadonlySet<number>) => void;
};

export type ThreadSync = ReturnType<typeof createThreadSync>;

export function createThreadSync(queryClient: QueryClient, port: ThreadSyncPort) {
  const retrying = new Set<number>();
  const behind = new Set<number>();
  const unsentHeard = new Map<number, Set<number>>();

  const threadQuery = (id: number) =>
    queryClient.getQueryCache().find({ queryKey: port.threadKey(id) });
  const cached = (id: number) => queryClient.getQueryData<ThreadData>(port.threadKey(id));
  const isShown = (id: number) => (threadQuery(id)?.getObserversCount() ?? 0) > 0;

  function isLoading(id: number) {
    const query = threadQuery(id);
    return query !== undefined && query.state.data === undefined;
  }

  const withUnsent = (id: number, data: ThreadData) => {
    const heard = unsentHeard.get(id);
    return heard ? markUnsent(data, heard) : data;
  };

  const cachedThreadIds = () =>
    queryClient
      .getQueryCache()
      .findAll({ queryKey: port.threadsKey })
      .flatMap((query) => {
        const id = (query.state.data as ThreadData | undefined)?.pages[0]?.conversation.id;
        return id === undefined ? [] : [id];
      });

  async function pullNewer(id: number) {
    for (;;) {
      const data = cached(id);
      if (!data) {
        behind.delete(id);
        return true;
      }
      const result = await port.readThread({ id, after: newestId(data) });
      if (!result) return false;
      queryClient.setQueryData<ThreadData>(port.threadKey(id), (old) =>
        old ? withUnsent(id, appendToThread(old, result)) : old,
      );
      if (!result.hasMore) {
        behind.delete(id);
        return true;
      }
    }
  }

  async function retryNewer(id: number) {
    if (retrying.has(id)) return;
    retrying.add(id);
    try {
      for (let attempt = 0; isShown(id); attempt++) {
        await port.waitToRetry(catchUpDelay(attempt));
        if (!isShown(id)) break;
        if (await pullNewer(id)) return;
      }
      behind.add(id);
    } finally {
      retrying.delete(id);
    }
  }

  async function appendNewer(id: number) {
    const loading = threadQuery(id);
    if (loading?.state.fetchStatus === "fetching") await loading.promise?.catch(noop);
    if (!(await pullNewer(id))) {
      if (isShown(id)) void retryNewer(id);
      else behind.add(id);
    }
  }

  async function refreshOffers(id: number) {
    const data = cached(id);
    const ids = data ? liveOfferIds(data).slice(-OFFER_VIEWS_LIMIT) : [];
    if (ids.length === 0) return;
    const views = await port.readOffers(ids);
    if (!views) return;
    queryClient.setQueryData<ThreadData>(port.threadKey(id), (old) =>
      old ? patchOffers(old, views) : old,
    );
  }

  async function fetchNewer(id: number) {
    await appendNewer(id);
    await refreshOffers(id);
  }

  async function syncUnsent(id: number) {
    const page = await port.readThread({ id });
    if (!page) return;
    const ids = unsentIds(page);
    if (ids.size === 0) return;
    queryClient.setQueryData<ThreadData>(port.threadKey(id), (old) =>
      old ? markUnsent(old, ids) : old,
    );
    port.unsent(ids);
  }

  return {
    fetchNewer,

    message(event: ChatMessageEvent) {
      const id = event.conversationId;
      const held = cached(id);
      const live = held ? appendLiveMessage(held, event) : null;
      if (live?.kind === "appended") {
        queryClient.setQueryData<ThreadData>(port.threadKey(id), withUnsent(id, live.data));
      } else if (live?.kind === "gap" || (!held && isLoading(id))) {
        void fetchNewer(id);
      }
    },

    unsend(id: number, messageId: number) {
      unsentHeard.set(id, (unsentHeard.get(id) ?? new Set()).add(messageId));
      if (isLoading(id)) void fetchNewer(id);
      queryClient.setQueryData<ThreadData>(port.threadKey(id), (old) =>
        old ? markUnsent(old, new Set([messageId])) : old,
      );
      port.unsent(new Set([messageId]));
    },

    async resync(id: number) {
      await fetchNewer(id);
      await syncUnsent(id);
    },

    catchUpIfBehind(id: number) {
      if (behind.has(id)) void fetchNewer(id).catch(() => undefined);
    },

    fetchNewerEverywhere() {
      return Promise.all(cachedThreadIds().map((id) => fetchNewer(id)));
    },

    syncUnsentEverywhere() {
      return Promise.all(cachedThreadIds().map((id) => syncUnsent(id)));
    },
  };
}
