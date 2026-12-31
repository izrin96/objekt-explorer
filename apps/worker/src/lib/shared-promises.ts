/**
 * One promise for each key, for everyone who asks. A plain `Map` of promises can stop the worker:
 * one that rejects while its caller still awaits something else is an unhandled rejection. Here it
 * waits, and rejects for each caller that awaits it.
 */
export function sharedPromises<K, V>() {
  const started = new Map<K, Promise<V>>();
  return (key: K, load: () => Promise<V>): Promise<V> => {
    let promise = started.get(key);
    if (!promise) {
      promise = load();
      promise.catch(() => {});
      started.set(key, promise);
    }
    return promise;
  };
}
