import { useEffect } from "react";

import { client } from "@/lib/orpc";

import { failedReportAt, lastReportKey, shouldReport, storedLastReport } from "./activity";

// no `scroll`: it also fires for scrolls the app makes, such as a thread following a new message;
// `pointerdown` covers touch
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel"] as const;

function readShared(key: string, now: number) {
  try {
    return storedLastReport(localStorage.getItem(key), now);
  } catch {
    return undefined;
  }
}

function writeShared(key: string, at: number) {
  try {
    localStorage.setItem(key, String(at));
  } catch {}
}

export function useActivityReporter(userId: string) {
  useEffect(() => {
    const key = lastReportKey(userId);
    let lastReport: number | undefined;

    const onActivity = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!shouldReport(lastReport, now)) return;
      const shared = readShared(key, now);
      if (shared !== undefined && !shouldReport(shared, now)) {
        lastReport = shared;
        return;
      }
      lastReport = now;
      writeShared(key, now);
      void client.presence.active().catch(() => {
        lastReport = failedReportAt(Date.now());
        if (readShared(key, Date.now()) === now) writeShared(key, lastReport);
      });
    };

    const options = { capture: true, passive: true };
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, options);
    document.addEventListener("visibilitychange", onActivity);
    onActivity();

    return () => {
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, options);
      document.removeEventListener("visibilitychange", onActivity);
    };
  }, [userId]);
}
