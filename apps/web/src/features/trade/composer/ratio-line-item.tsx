import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { isNoRatio, RATIO_MAX } from "@repo/api/schemas/trade-ratio";
import { useRef } from "react";
import { flushSync } from "react-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useEditList } from "@/features/list/actions";
import { type StoredList, toDraft, toEditInput } from "@/features/list/list-draft";
import { NumberSentence } from "@/features/list/number-sentence";
import {
  ownRatioWords,
  postRatioText,
  ratioPair,
  type RatioSide,
} from "@/features/list/ratio-text";
import { m } from "@/paraglide/messages";

import { type RatioLineState, type RatioNumbers, ratioToSend, type TypedRatio } from "./ratio-line";

export type RatioLineProps = {
  line: RatioLineState;
  onTyped: (typed: TypedRatio) => void;
};

export function RatioLine({ line, onTyped }: RatioLineProps) {
  const root = useRef<HTMLDivElement>(null);
  if (line.kind === "off") return null;
  const ratio = line.kind === "line" ? ratioToSend(line) : undefined;
  const change = (typed: TypedRatio) => {
    flushSync(() => onTyped(typed));
    root.current?.querySelector<HTMLElement>("input, button")?.focus();
  };

  return (
    <div ref={root} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {line.kind === "line" ? (
        <>
          <RatioSentence ratio={line.ratio} onChange={onTyped} />
          <div className="flex items-center gap-2">
            {ratio && !isNoRatio(ratio) ? (
              <Badge aria-hidden variant="outline">
                {postRatioText(ratio)}
              </Badge>
            ) : null}
            <Button variant="ghost" size="xs" onClick={() => change("none")}>
              <XIcon />
              {m.ratio_remove()}
            </Button>
          </div>
        </>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          className="-ms-2"
          onClick={() =>
            change(line.kind === "both" ? ratioPair(line.have, "have") : { give: 1, get: 1 })
          }
        >
          <PlusIcon />
          {line.kind === "both" ? m.ratio_set_one() : m.ratio_add()}
        </Button>
      )}
    </div>
  );
}

function RatioSentence({
  ratio,
  onChange,
}: {
  ratio: RatioNumbers;
  onChange: (ratio: RatioNumbers) => void;
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3">
      <NumberSentence
        sentence={m.ratio_form_give}
        value={ratio.give}
        onChange={(give) => onChange({ ...ratio, give })}
        max={RATIO_MAX}
        emptyIsOne
      />
      <NumberSentence
        sentence={m.ratio_form_get}
        value={ratio.get}
        onChange={(get) => onChange({ ...ratio, get })}
        max={RATIO_MAX}
        emptyIsOne
      />
    </div>
  );
}

export function SideRatio({
  stored,
  side,
  ratio,
  removable,
}: {
  stored: StoredList;
  side: RatioSide;
  ratio: number;
  removable: boolean;
}) {
  const edit = useEditList(m.ratio_set_success);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2">
      <p className="text-sm text-pretty">{ownRatioWords(ratioPair(ratio, side))}</p>
      {removable ? (
        <Button
          variant="ghost"
          size="xs"
          loading={edit.isPending}
          onClick={() =>
            edit.mutate(toEditInput(stored.slug, { ...toDraft(stored), ratio: null }, stored.ratio))
          }
        >
          <XIcon />
          {m.ratio_remove()}
        </Button>
      ) : null}
    </div>
  );
}
