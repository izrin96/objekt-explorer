import type { Ref } from "react";

import { MessageMarkup } from "@/components/shared/message-markup";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export type NumberMessage = {
  (inputs: { n: number | string }): string;
  parts: (inputs: { n: number | string }) => ReturnType<typeof m.ratio_form_give.parts>;
};

export function NumberSentence({
  sentence,
  name = sentence({ n: m.ratio_how_many() }),
  value,
  onChange,
  max,
  disabled,
  describedBy,
  emptyIsOne = false,
  inputRef,
  className,
  fieldClassName,
}: {
  sentence: NumberMessage;
  name?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  max: number;
  disabled?: boolean;
  describedBy?: string;
  emptyIsOne?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  className?: string;
  fieldClassName?: string;
}) {
  return (
    <span className={cn("text-sm leading-10", className)}>
      <MessageMarkup
        parts={sentence.parts({ n: "" })}
        markup={{
          n: (counter) => (
            <span className="whitespace-nowrap">
              <NumberField
                value={value}
                onValueChange={onChange}
                min={1}
                max={max}
                format={{ maximumFractionDigits: 0 }}
                disabled={disabled}
                className={cn("mx-1 inline-flex w-30 align-middle", fieldClassName)}
              >
                <NumberFieldGroup>
                  <NumberFieldDecrement
                    disabled={value === null}
                    className="disabled:opacity-64"
                    aria-label={m.ratio_fewer({ name })}
                  />
                  <NumberFieldInput
                    ref={inputRef}
                    className="px-0"
                    aria-label={name}
                    aria-describedby={describedBy}
                    onBlur={emptyIsOne && value === null ? () => onChange(1) : undefined}
                  />
                  <NumberFieldIncrement aria-label={m.ratio_more({ name })} />
                </NumberFieldGroup>
              </NumberField>
              {counter}
            </span>
          ),
        }}
      />
    </span>
  );
}
