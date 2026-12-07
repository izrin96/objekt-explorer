import { type ComponentProps, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { m } from "@/paraglide/messages";

import type { FollowBlock, FollowChoice } from "./follow-choices";

function blockText(block: FollowBlock, titleOf: (anchor: string) => string) {
  switch (block.reason) {
    case "needs_profile":
      return m.trade_line_needs_profile();
    case "in_post":
      return m.trade_composer_follow_in_post({ post: titleOf(block.slug) });
    case "partner_in_post":
      return m.trade_composer_follow_partner_in_post({
        list: block.partner,
        post: titleOf(block.slug),
      });
  }
}

/**
 * Follow a list…: the viewer's lists that can hold a side, each one `planPost` would refuse
 * disabled with why. The pick is confirmed with the button, so arrowing through the radios follows
 * nothing.
 */
export function FollowListDialog({
  choices,
  current,
  titleOf,
  open,
  onOpenChange,
  onFollow,
  finalFocus,
}: {
  choices: FollowChoice[];
  /** the list the side follows now, if any */
  current: string | null;
  /** another post's title, by its anchor slug */
  titleOf: (anchor: string) => string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onFollow: (slug: string) => void;
  /** opened from code, not a trigger, so the caller says where focus goes back to */
  finalFocus?: ComponentProps<typeof DialogPopup>["finalFocus"];
}) {
  const id = useId();
  const [picked, setPicked] = useState<string | null>(null);
  const value = picked ?? current;
  const pickable = choices.some((choice) => choice.block === null);

  const change = (next: boolean) => {
    if (!next) setPicked(null);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle className="font-display">{m.trade_composer_follow_title()}</DialogTitle>
          <DialogDescription id={`${id}-desc`}>{m.trade_composer_follow_desc()}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          {pickable ? null : (
            <p className="text-muted-foreground pb-2 text-sm text-pretty">
              {m.trade_composer_follow_none()}
            </p>
          )}
          <RadioGroup
            aria-label={m.trade_composer_follow_title()}
            aria-describedby={`${id}-desc`}
            value={value ?? ""}
            onValueChange={(next) => {
              const choice = choices.find((entry) => entry.list.slug === next);
              if (choice && choice.block === null) setPicked(choice.list.slug);
            }}
            className="gap-3 py-1"
          >
            {choices.map(({ list, block, bringsBack }) => {
              const note = block
                ? blockText(block, titleOf)
                : bringsBack
                  ? m.trade_composer_follow_brings_back({ post: bringsBack })
                  : null;
              return (
                <Field
                  key={list.slug}
                  disabled={block !== null}
                  className="w-full flex-row items-start gap-2.5"
                >
                  <Radio value={list.slug} disabled={block !== null} className="mt-0.5" />
                  <FieldLabel className="min-w-0 flex-col items-start gap-0.5 font-normal">
                    <span className="font-medium break-words">{list.name}</span>
                    {note ? <FieldDescription render={<span />}>{note}</FieldDescription> : null}
                  </FieldLabel>
                </Field>
              );
            })}
          </RadioGroup>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
          <Button
            disabled={value === null || value === current}
            onClick={() => {
              if (value === null) return;
              onFollow(value);
              change(false);
            }}
          >
            {m.trade_composer_follow_title()}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
