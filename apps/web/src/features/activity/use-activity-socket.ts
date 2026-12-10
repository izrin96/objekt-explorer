import { type ActivityMessage, activityItemSchema } from "@repo/api/schemas/activity";
import { ACTIVITY_CHANNEL } from "@repo/api/schemas/realtime";
import type { Centrifuge } from "centrifuge";
import { useEffect, useRef } from "react";

import { acquireRealtime, realtime } from "@/lib/realtime";

const HISTORY_LIMIT = 50;
const BATCH_MS = 100;

export function useActivitySocket({
  enabled,
  onMessage,
}: {
  enabled: boolean;
  onMessage: (message: ActivityMessage) => void;
}): void {
  const handler = useRef(onMessage);

  useEffect(() => {
    handler.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let pending: ActivityMessage["data"] = [];
    let flush: ReturnType<typeof setTimeout> | undefined;
    let detach: (() => void) | undefined;

    const attach = (connection: Centrifuge) => {
      const subscription =
        connection.getSubscription(ACTIVITY_CHANNEL) ??
        connection.newSubscription(ACTIVITY_CHANNEL);

      subscription.on("publication", (ctx) => {
        const item = activityItemSchema.safeParse(ctx.data);
        if (!item.success) return;
        pending.push(item.data);
        // not `??=`: the React Compiler skips any function that uses it
        if (flush === undefined) {
          flush = setTimeout(() => {
            const data = pending.toReversed();
            pending = [];
            flush = undefined;
            handler.current({ type: "transfer", data });
          }, BATCH_MS);
        }
      });

      subscription.on("subscribed", (ctx) => {
        if (ctx.wasRecovering && ctx.recovered) return;
        subscription
          .history({ limit: HISTORY_LIMIT, reverse: true })
          .then(({ publications }) => {
            if (!active) return;
            const data = publications.flatMap((publication) => {
              const item = activityItemSchema.safeParse(publication.data);
              return item.success ? [item.data] : [];
            });
            if (data.length > 0) handler.current({ type: "history", data });
          })
          .catch(() => undefined);
      });

      subscription.subscribe();
      const release = acquireRealtime(connection, { signedIn: false });
      detach = () => {
        release();
        subscription.removeAllListeners();
        subscription.unsubscribe();
        connection.removeSubscription(subscription);
      };
    };

    realtime()
      .then((connection) => {
        if (active) attach(connection);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      clearTimeout(flush);
      detach?.();
    };
  }, [enabled]);
}
