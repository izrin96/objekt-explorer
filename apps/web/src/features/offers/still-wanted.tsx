import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { client, orpc } from "@/lib/orpc";
import { m } from "@/paraglide/messages";

import { itemName } from "./format";
import type { Leg } from "./next-step";
import type { Collections } from "./pick";
import {
  droppedText,
  lineKey,
  removeText,
  type StillWantedLine,
  stillWantedLines,
  stillWantedText,
} from "./still-wanted-lines";

export function StillWanted({
  tradeId,
  legs,
  collections,
}: {
  tradeId: number;
  legs: Leg[];
  collections: Collections;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const lines = stillWantedLines(legs);
  const drop = useMutation({
    mutationFn: ({ line, always }: { line: StillWantedLine; always: boolean }) => {
      const { slug } = line.list;
      if (!always)
        return client.list.dropReceived({
          slug,
          collectionSlugs: [line.collectionSlug],
          version: line.list.version,
        });
      const collectionSlugs = [
        ...new Set(
          lines.filter((shown) => shown.list.slug === slug).map((shown) => shown.collectionSlug),
        ),
      ];
      return client.list.dropReceived({ slug, collectionSlugs, always, tradeId });
    },
    onSuccess: (result, { line, always }) => {
      const title = droppedText(line, result);
      if (title !== null) {
        const description = always ? m.offer_still_wanted_always_on() : undefined;
        toastManager.add({ type: "success", title, description });
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: orpc.offer.trade.key() }),
        queryClient.invalidateQueries({ queryKey: orpc.list.key() }),
      ]);
    },
    onError: () => toastManager.add({ type: "error", title: m.offer_still_wanted_error() }),
  });
  if (lines.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {lines.map((line) => {
        const { collectionSlug, list } = line;
        const key = lineKey(line);
        return (
          <li
            key={key}
            className="bg-secondary/50 flex flex-col gap-2 rounded-md border p-2.5 text-sm"
          >
            <p className="text-pretty wrap-anywhere">
              {stillWantedText(itemName({ collectionSlug }, collections), list)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={drop.isPending}
                onClick={() => drop.mutate({ line, always: false })}
              >
                {removeText(list)}
              </Button>
              <div className="flex min-w-0 flex-col items-start gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-describedby={`${id}-${key}`}
                  disabled={drop.isPending}
                  onClick={() => drop.mutate({ line, always: true })}
                >
                  {m.offer_still_wanted_always()}
                </Button>
                <p id={`${id}-${key}`} className="text-muted-foreground px-2.5 text-xs text-pretty">
                  {m.offer_still_wanted_always_desc()}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
