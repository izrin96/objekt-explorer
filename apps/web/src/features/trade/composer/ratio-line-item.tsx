import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { isNoRatio, RATIO_MAX } from "@repo/api/schemas/trade-ratio";
import { useId, useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useEditList } from "@/features/list/actions";
import { type StoredList, toDraft, toEditInput } from "@/features/list/list-draft";
import { type NumberMessage, NumberSentence } from "@/features/list/number-sentence";
import { RatioFieldBadge } from "@/features/list/ratio-chip";
import {
  ownRatioWords,
  postRatioText,
  ratioPair,
  type RatioSide,
} from "@/features/list/ratio-text";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import {
  offersMeet,
  type RatioLineState,
  type RatioNumbers,
  ratioToSend,
  type TypedRatio,
} from "./ratio-line";

export type RatioLineProps = {
  line: RatioLineState;
  onTyped: (typed: TypedRatio) => void;
};

export function RatioLine({
  line,
  sides,
  onTyped,
}: RatioLineProps & { sides: { have: boolean; want: boolean } }) {
  const root = useRef<HTMLDivElement>(null);
  const meetId = useId();
  if (line.kind === "off") return null;
  const ratio = line.kind === "line" ? ratioToSend(line) : undefined;
  const meets = offersMeet(line, sides);
  const change = (typed: TypedRatio) => {
    flushSync(() => onTyped(typed));
    const element = root.current;
    (element?.querySelector("input") ?? element?.querySelector("button"))?.focus();
  };

  return (
    <div ref={root} className="@container min-w-0">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        {line.kind === "line" ? (
          <>
            <RatioSentence
              ratio={line.ratio}
              onChange={onTyped}
              describedBy={meets ? meetId : undefined}
            />
            <div className="flex items-center gap-2">
              {ratio && !isNoRatio(ratio) ? <RatioFieldBadge text={postRatioText(ratio)} /> : null}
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
      {meets ? (
        <p id={meetId} className="text-muted-foreground mt-2 text-xs text-pretty">
          {m.ratio_post_offers({
            give: formatCount(meets.give),
            get: formatCount(meets.get),
          })}
        </p>
      ) : null}
    </div>
  );
}

function RatioSentence({
  ratio,
  onChange,
  describedBy,
}: {
  ratio: RatioNumbers;
  onChange: (ratio: RatioNumbers) => void;
  describedBy?: string;
}) {
  return (
    <div className="grid w-full grid-cols-2 gap-x-3 @md:flex @md:w-auto">
      <PostNumber
        sentence={m.ratio_form_give}
        describedBy={describedBy}
        value={ratio.give}
        onChange={(give) => onChange({ ...ratio, give })}
      />
      <PostNumber
        sentence={m.ratio_form_get}
        describedBy={describedBy}
        value={ratio.get}
        onChange={(get) => onChange({ ...ratio, get })}
      />
    </div>
  );
}

function PostNumber({
  sentence,
  value,
  onChange,
  describedBy,
}: {
  sentence: NumberMessage;
  value: number | null;
  onChange: (value: number | null) => void;
  describedBy?: string;
}) {
  return (
    <NumberSentence
      sentence={sentence}
      name={sentence({ n: "" }).trim()}
      value={value}
      onChange={onChange}
      max={RATIO_MAX}
      describedBy={describedBy}
      emptyIsOne
      className="flex min-w-0 flex-col gap-1 leading-6 @md:flex-row @md:items-center @md:gap-2"
      fieldClassName="mx-0 w-full max-w-36 @md:w-30"
    />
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
