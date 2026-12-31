export function sharedPromises<K, V>() {
  const started = new Map<K, Promise<V>>();
  return (key: K, load: () => Promise<V>): Promise<V> => {
    let promise = started.get(key);
    if (!promise) {
      promise = load();
      // a rejection before any caller awaits it is unhandled, which stops the worker
      promise.catch(() => {});
      started.set(key, promise);
    }
    return promise;
  };
}
