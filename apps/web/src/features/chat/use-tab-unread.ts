import { useEffect } from "react";

import { tabBase, tabTitle } from "./tab-title";

// The router rewrites <title> on navigation. Any title not written here becomes the base, less
// our own prefix (an extension may write around it), so the prefix cannot stack. Mount this once.
export function useTabUnread(count: number) {
  useEffect(() => {
    let base = document.title;
    let written = base;
    const apply = () => {
      written = tabTitle(count, base);
      if (document.title !== written) document.title = written;
    };
    const observer = new MutationObserver(() => {
      if (document.title === written) return;
      base = tabBase(count, document.title);
      apply();
    });
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    apply();

    return () => {
      observer.disconnect();
      if (document.title === written) document.title = base;
    };
  }, [count]);

  useEffect(() => {
    if (count > 0) navigator.setAppBadge?.(count).catch(() => {});
    else navigator.clearAppBadge?.().catch(() => {});
  }, [count]);

  useEffect(() => () => void navigator.clearAppBadge?.().catch(() => {}), []);
}
