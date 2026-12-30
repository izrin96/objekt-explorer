import { useId } from "react";

import { MessageMarkup } from "@/components/shared/message-markup";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import { m } from "@/paraglide/messages";

import { ratioPair, ratioSentence, type RatioSide, type RatioSubject } from "./ratio-text";

const RATIO_MAX = 99;

/** One of a ratio's numbers, sized to sit inside its sentence. `label` is the whole sentence. */
export function RatioNumber({
  value,
  onChange,
  label,
  disabled = false,
  describedBy,
  emptyIsOne = false,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  disabled?: boolean;
  describedBy?: string;
  emptyIsOne?: boolean;
}) {
  return (
    <NumberField
      value={value}
      onValueChange={onChange}
      min={1}
      max={RATIO_MAX}
      format={{ maximumFractionDigits: 0 }}
      disabled={disabled}
      className="mx-0.5 inline-flex w-14 align-middle"
    >
      <NumberFieldGroup>
        <NumberFieldInput
          aria-label={label}
          aria-describedby={describedBy}
          onBlur={emptyIsOne && value === null ? () => onChange(1) : undefined}
        />
      </NumberFieldGroup>
    </NumberField>
  );
}

export function RatioField({
  side,
  subject,
  value,
  onChange,
  hint,
  disabled,
}: {
  side: RatioSide;
  subject: RatioSubject;
  value: number | null;
  onChange: (ratio: number | null) => void;
  hint?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const sentence = ratioSentence(side, subject);
  const typed = side === "have" ? "get" : "give";
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="text-sm leading-9">
        <MessageMarkup
          parts={sentence.parts(ratioPair(value ?? "", side))}
          markup={{
            give: (children) => children,
            get: (children) => children,
            [typed]: () => (
              <RatioNumber
                value={value}
                onChange={onChange}
                label={sentence(ratioPair(m.ratio_how_many(), side))}
                disabled={disabled}
                describedBy={hint ? id : undefined}
              />
            ),
          }}
        />
      </div>
      {hint ? (
        <p id={id} className="text-muted-foreground text-xs text-pretty">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
