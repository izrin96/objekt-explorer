import { CheckIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { useId, useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import type { OfferRuleRemove } from "./offer-rule-state";

export function OfferRuleItem({
  open,
  remove,
  onChange,
  holds,
}: {
  open: boolean;
  remove: OfferRuleRemove;
  onChange: (open: boolean) => void;
  holds: boolean;
}) {
  const lineId = useId();
  const itemRef = useRef<HTMLDivElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const set = (next: boolean) => {
    flushSync(() => onChange(next));
    if (!next) addRef.current?.focus();
    else if (removeRef.current && !removeRef.current.disabled) removeRef.current.focus();
    else itemRef.current?.focus();
  };

  const line =
    remove === "none"
      ? m.trade_composer_offer_rule_needs_wants()
      : remove === "disabled"
        ? null
        : holds
          ? m.trade_composer_offer_rule_also_off_want()
          : m.trade_composer_offer_rule_also_money();

  return open ? (
    <div
      ref={itemRef}
      role="group"
      tabIndex={-1}
      aria-label={m.trade_offer_rule_open()}
      aria-describedby={line ? lineId : undefined}
      className="focus-visible:ring-ring flex min-w-0 flex-col items-start gap-1.5 rounded-md outline-none focus-visible:ring-2"
    >
      <div className="flex max-w-full min-w-0 items-center gap-1">
        <span className="bg-muted inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium">
          <CheckIcon aria-hidden className="size-3.5 shrink-0" />
          {m.trade_offer_rule_open()}
        </span>
        {remove === "none" ? null : (
          <Button
            ref={removeRef}
            variant="ghost"
            size="icon-xs"
            className="shrink-0"
            disabled={remove === "disabled"}
            aria-describedby={line ? lineId : undefined}
            aria-label={m.trade_composer_offer_rule_remove()}
            title={m.trade_composer_offer_rule_remove()}
            onClick={() => set(false)}
          >
            <XIcon />
          </Button>
        )}
      </div>
      {line ? (
        <p id={lineId} className="text-muted-foreground text-xs text-pretty">
          {line}
        </p>
      ) : null}
    </div>
  ) : (
    <div className="flex min-w-0 flex-col items-start gap-1.5">
      <p className="text-muted-foreground text-xs text-pretty">
        {holds
          ? m.trade_composer_offer_rule_want_only()
          : m.trade_composer_offer_rule_top_up_only()}
      </p>
      <Button ref={addRef} variant="outline" size="xs" onClick={() => set(true)}>
        <PlusIcon />
        {m.trade_composer_offer_rule_add()}
      </Button>
    </div>
  );
}
