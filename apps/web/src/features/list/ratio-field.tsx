import { ArrowCounterClockwiseIcon } from "@phosphor-icons/react";
import { type FollowedRatio, ownRatioOf, RATIO_MAX } from "@repo/api/schemas/trade-ratio";
import { useId, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import { NumberSentence } from "./number-sentence";
import {
  followedText,
  type RatioSide,
  type RatioSubject,
  ratioFieldSentence,
  ratioText,
} from "./ratio-text";

export function RatioField({
  side,
  subject,
  value,
  onChange,
  follows = null,
  disabled,
}: {
  side: RatioSide;
  subject: RatioSubject;
  value: number | null;
  onChange: (ratio: number | null) => void;
  follows?: FollowedRatio;
  disabled?: boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const followed = follows === null ? null : followedText(follows, side);
  const onPost = typeof follows !== "number";
  const own = ownRatioOf(value, follows);
  const badge = own === null ? followed : ratioText(own, side);
  return (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2">
        <NumberSentence
          sentence={ratioFieldSentence(side, subject)}
          value={value}
          onChange={onChange}
          max={RATIO_MAX}
          disabled={disabled}
          describedBy={followed === null ? undefined : id}
          inputRef={input}
        />
        {badge === null ? null : (
          <Badge
            aria-hidden
            variant="outline"
            className={
              own === null ? "text-muted-foreground border-muted-foreground border-dashed" : ""
            }
          >
            {badge}
          </Badge>
        )}
      </div>
      {followed === null ? null : value === null ? (
        <p id={id} className="text-muted-foreground flex min-h-7 items-center text-xs sm:min-h-6">
          {onPost ? m.ratio_same_post({ ratio: followed }) : m.ratio_same_list({ ratio: followed })}
        </p>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          className="-ms-2"
          disabled={disabled}
          onClick={() => {
            input.current?.focus();
            onChange(null);
          }}
        >
          <ArrowCounterClockwiseIcon />
          {onPost ? m.ratio_use_post({ ratio: followed }) : m.ratio_use_list({ ratio: followed })}
        </Button>
      )}
    </div>
  );
}
