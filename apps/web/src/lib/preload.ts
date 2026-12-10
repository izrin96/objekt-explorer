/** Fetches a lazily loaded chunk once the page has loaded and the browser is idle. */
export function preloadWhenIdle(load: () => Promise<unknown>) {
  const run = () => void load().catch(() => undefined);
  const whenIdle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 5000 });
    else setTimeout(run, 2000);
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
}
