import type { Ref } from "react";

import { MessageMarkup } from "@/components/shared/message-markup";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { m } from "@/paraglide/messages";

export type NumberMessage = {
  (inputs: { n: number | string }): string;
  parts: (inputs: { n: number | string }) => ReturnType<typeof m.ratio_form_give.parts>;
};

export function NumberSentence({
  sentence,
  value,
  onChange,
  max,
  disabled,
  describedBy,
  emptyIsOne = false,
  inputRef,
}: {
  sentence: NumberMessage;
  value: number | null;
  onChange: (value: number | null) => void;
  max: number;
  disabled?: boolean;
  describedBy?: string;
  emptyIsOne?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const name = sentence({ n: m.ratio_how_many() });
  return (
    <span className="text-sm leading-10">
      <MessageMarkup
        parts={sentence.parts({ n: "" })}
        markup={{
          n: () => (
            <NumberField
              value={value}
              onValueChange={onChange}
              min={1}
              max={max}
              format={{ maximumFractionDigits: 0 }}
              disabled={disabled}
              className="mx-1 inline-flex w-30 align-middle"
            >
              <NumberFieldGroup>
                <NumberFieldDecrement aria-label={m.ratio_fewer({ name })} />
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
          ),
        }}
      />
    </span>
  );
}
