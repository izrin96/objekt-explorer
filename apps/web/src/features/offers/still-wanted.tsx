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
  type StillWantedBox,
  stillWantedBoxes,
  type StillWantedLine,
  stillWantedText,
  wantedObjektName,
} from "./still-wanted-lines";

type Sent = { box: StillWantedBox; line?: StillWantedLine };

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
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  // the press to give focus back for: disabling or removing its button drops focus to the page
  const after = useRef<{ sent: Sent; next?: string; pressed: HTMLButtonElement } | null>(null);
  const drop = useMutation({
    mutationFn: ({ box: { slug, lines }, line }: Sent) =>
      client.list.dropReceived(
        line
          ? { slug, collectionSlugs: [line.collectionSlug], version: line.list.version }
          : {
              slug,
              collectionSlugs: [...new Set(lines.map((shown) => shown.collectionSlug))],
              always: true,
              tradeId,
            },
      ),
    onSuccess: (result, { box, line }) => {
      const title = droppedText(box.name, result);
      if (title !== null) {
        const description = line ? undefined : m.offer_still_wanted_always_on();
        toastManager.add({ type: "success", title, description });
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: orpc.offer.trade.key() }),
        queryClient.invalidateQueries({ queryKey: orpc.list.key() }),
      ]);
    },
    onError: () => toastManager.add({ type: "error", title: m.offer_still_wanted_error() }),
  });
  useEffect(() => {
    const move = after.current;
    if (!move || drop.isPending || drop.variables !== move.sent) return;
    after.current = null;
    if (document.activeElement !== document.body) return;
    const { box, line } = move.sent;
    const stays = line
      ? boxes.some(({ lines }) => lines.some((shown) => lineKey(shown) === lineKey(line)))
      : boxes.some(({ slug }) => slug === box.slug);
    const next = move.next === undefined ? undefined : buttons.current.get(move.next);
    (stays ? move.pressed : (next ?? headingRef.current))?.focus({ preventScroll: true });
  });
  if (boxes.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2">
      {boxes.map((box) => {
        const press = (pressed: HTMLButtonElement, line?: StillWantedLine) => {
          const sent = { box, line };
          const next = line && box.lines[box.lines.indexOf(line) + 1];
          after.current = { sent, next: next && lineKey(next), pressed };
          drop.mutate(sent);
        };
        const titleId = `${id}-${box.slug}-title`;
        const descId = `${id}-${box.slug}`;
        return (
          <li
            key={box.slug}
            className="bg-secondary/50 flex flex-col gap-2 rounded-md border p-2.5 text-sm"
          >
            <p id={titleId} className="text-pretty wrap-anywhere">
              {m.offer_still_wanted_box({ list: box.name })}
            </p>
            <ul aria-labelledby={titleId} className="flex flex-col gap-1.5">
              {box.lines.map((line) => {
                const key = lineKey(line);
                const name = itemName({ collectionSlug: line.collectionSlug }, collections);
                const objekt = wantedObjektName(name, line.list);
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
                      aria-labelledby={`${id}-${key} ${id}-${key}-name`}
                      disabled={drop.isPending}
                      onClick={(event) => press(event.currentTarget, line)}
                    >
                      {removeText(line.list)}
                    </Button>
                    <span id={`${id}-${key}-name`} hidden>
                      {objekt}
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="flex min-w-0 flex-col items-start gap-1">
              <Button
                variant="outline"
                size="sm"
                aria-describedby={descId}
                disabled={drop.isPending}
                onClick={(event) => press(event.currentTarget)}
              >
                {m.offer_still_wanted_always()}
              </Button>
              <p id={descId} className="text-muted-foreground text-xs text-pretty">
                {m.offer_still_wanted_always_desc()}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
