import { CheckIcon, PlusIcon, XIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

export function OfferRuleItem({
  open,
  onChange,
  holds,
}: {
  open: boolean;
  onChange: (open: boolean) => void;
  holds: boolean;
}) {
  const removeRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const set = (next: boolean) => {
    flushSync(() => onChange(next));
    (next ? removeRef : addRef).current?.focus();
  };

  return open ? (
    <div className="flex min-w-0 items-center gap-1">
      <span className="bg-muted inline-flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium">
        <CheckIcon aria-hidden className="size-3.5 shrink-0" />
        {m.trade_offer_rule_open()}
      </span>
      <Button
        ref={removeRef}
        variant="ghost"
        size="icon-xs"
        className="shrink-0"
        aria-label={m.trade_composer_offer_rule_remove()}
        title={m.trade_composer_offer_rule_remove()}
        onClick={() => set(false)}
      >
        <XIcon />
      </Button>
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
