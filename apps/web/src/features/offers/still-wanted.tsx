import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type RefObject, useEffect, useId, useRef } from "react";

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
  stillWantedBoxes,
  type StillWantedLine,
  stillWantedText,
  wantedObjektName,
} from "./still-wanted-lines";

export function StillWanted({
  tradeId,
  legs,
  collections,
  headingRef,
}: {
  tradeId: number;
  legs: Leg[];
  collections: Collections;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const boxes = stillWantedBoxes(legs);
  const lines = boxes.flatMap((box) => box.lines);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  // where focus goes once the pressed line is gone: the button that went with it had it
  const after = useRef<{ gone: string; next: string | undefined } | null>(null);
  useEffect(() => {
    const move = after.current;
    if (!move || lines.some((line) => lineKey(line) === move.gone)) return;
    after.current = null;
    if (document.activeElement !== document.body) return;
    const next = move.next === undefined ? undefined : buttons.current.get(move.next);
    (next ?? headingRef.current)?.focus({ preventScroll: true });
  });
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
  if (boxes.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {boxes.map((box) => {
        const press = (line: StillWantedLine, always: boolean) => {
          const at = box.lines.indexOf(line);
          // `always` empties the box
          const next = always ? undefined : box.lines[at + 1];
          after.current = { gone: lineKey(line), next: next && lineKey(next) };
          drop.mutate({ line, always });
        };
        const descId = `${id}-${box.slug}`;
        return (
          <li
            key={box.slug}
            className="bg-secondary/50 flex flex-col gap-2 rounded-md border p-2.5 text-sm"
          >
            <p className="text-pretty wrap-anywhere">
              {m.offer_still_wanted_box({ list: box.name })}
            </p>
            <ul className="flex flex-col gap-1.5">
              {box.lines.map((line) => {
                const key = lineKey(line);
                const name = itemName({ collectionSlug: line.collectionSlug }, collections);
                const objekt = wantedObjektName(name, line.list);
                const many = (line.list.count ?? 1) > 1;
                return (
                  <li key={key} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 wrap-anywhere">
                      {stillWantedText(name, line.list)}
                    </span>
                    <Button
                      id={`${id}-${key}`}
                      ref={(button: HTMLButtonElement | null) => {
                        if (button) buttons.current.set(key, button);
                        return () => void buttons.current.delete(key);
                      }}
                      variant="outline"
                      size="sm"
                      aria-label={many ? undefined : m.offer_remove_item({ name: objekt })}
                      aria-labelledby={many ? `${id}-${key} ${id}-${key}-name` : undefined}
                      disabled={drop.isPending}
                      onClick={() => press(line, false)}
                    >
                      {removeText(line.list)}
                    </Button>
                    {many ? (
                      <span id={`${id}-${key}-name`} hidden>
                        {objekt}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <Button
                variant="ghost"
                size="sm"
                aria-describedby={descId}
                disabled={drop.isPending}
                // any of the box's lines: the call takes them all
                onClick={() => press(box.lines[0]!, true)}
              >
                {m.offer_still_wanted_always()}
              </Button>
              <p id={descId} className="text-muted-foreground px-2.5 text-xs text-pretty">
                {m.offer_still_wanted_always_desc()}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
