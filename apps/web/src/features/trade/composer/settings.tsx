import type { PlanList, PostKind, PostPlan } from "@repo/api/schemas/trade-post";
import { POST_KINDS } from "@repo/api/schemas/trade-post";
import { type ClipboardEvent, useId } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioPrimitive } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { TagBadge } from "@/features/list/tag-label";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import {
  type Choice,
  type PostInput,
  choiceForKind,
  pairedPartner,
  withAlsoSwap,
} from "../composer-choice";
import { OptionCheck, UnpairPrompt, UnpairedNote } from "../composer-lists";
import { KIND_DESC, KIND_LABEL, KIND_TAG, type Slot } from "../post-kind-text";
import { clipPostName, pastePostName } from "./post-name-input";
import { type SideDraft, type SideDrafts } from "./side-draft";
import { SideSettings } from "./side-settings";

/** What the post is for, its sides' settings and its options. Post sits apart, in `PostButton`. */
export function ComposerSettings({
  lists,
  choice,
  onChoice,
  request,
  plan,
  drafts,
  onDraft,
  name,
  onName,
  description,
  descriptionFrom,
  onDescription,
  className,
}: {
  lists: PlanList[];
  choice: Choice;
  /** a change of kind or Also swap can drop a started side, so the page decides what it costs */
  onChoice: (next: Choice) => void;
  /** null until a kind is picked */
  request: PostInput | null;
  plan: PostPlan | null;
  drafts: SideDrafts;
  onDraft: (role: Slot, patch: Partial<SideDraft>) => void;
  name: string;
  onName: (text: string) => void;
  /** null while the post's lead side follows a list, whose description the post shows */
  description: string | null;
  /** that list's name, for the note in the field's place */
  descriptionFrom: string | null;
  onDescription: (text: string) => void;
  className?: string;
}) {
  const kind = choice.kind;
  const side = (slot: Slot) => {
    if (!kind) return null;
    const slug = choice[slot];
    const partner = plan ? pairedPartner(plan, slug, lists) : null;
    return (
      <div key={slot} className="flex min-w-0 flex-col gap-3">
        <SideSettings
          role={slot}
          slug={slug}
          list={lists.find((list) => list.slug === slug)}
          draft={drafts[slot]}
          onDraft={(patch) => onDraft(slot, patch)}
        />
        {partner !== null ? (
          <UnpairPrompt
            kind={kind}
            prompt={{ partner, onUnpair: () => onChoice({ ...choice, unpair: true }) }}
          />
        ) : null}
      </div>
    );
  };

  const alsoPayCheck = request ? (
    <OptionCheck
      label={m.trade_composer_also_pay()}
      hint={
        choice.want === null
          ? m.trade_composer_also_pay_needs_want()
          : m.trade_composer_also_pay_hint()
      }
      checked={request.alsoPay}
      disabled={choice.want === null}
      onChange={(alsoPay) => onChoice({ ...choice, alsoPay })}
    />
  ) : null;

  return (
    <div className={cn("flex min-w-0 flex-col gap-5", className)}>
      <KindSegment kind={kind} onChange={(next) => onChoice(choiceForKind(choice, next))} />
      {kind === null ? null : <NameField value={name} onChange={onName} />}
      {kind === "swap" ? (
        <>
          {side("have")}
          {side("want")}
          {alsoPayCheck}
        </>
      ) : kind === "sell" ? (
        <>
          {side("sale")}
          <p className="text-muted-foreground -mt-3 text-xs text-pretty">
            {m.trade_composer_sale_note()}
          </p>
          <OptionCheck
            label={m.trade_composer_also_swap()}
            hint={
              choice.alsoSwap
                ? m.trade_composer_also_swap_hint()
                : m.trade_composer_also_swap_off_hint()
            }
            checked={choice.alsoSwap}
            disabled={false}
            onChange={(alsoSwap) => onChoice(withAlsoSwap(choice, alsoSwap))}
          />
          {/* what the seller would swap for, once the sale list takes swaps */}
          {choice.alsoSwap ? (
            <>
              {side("want")}
              {alsoPayCheck}
            </>
          ) : null}
        </>
      ) : kind === "buy" ? (
        side("want")
      ) : null}
      {plan?.ok && request ? <UnpairedNote lists={lists} plan={plan} picked={request} /> : null}
      {kind === null ? null : description !== null ? (
        <DescriptionField value={description} onChange={onDescription} />
      ) : descriptionFrom !== null ? (
        <p className="text-muted-foreground text-xs text-pretty">
          {m.trade_composer_description_follows({ list: descriptionFrom })}
        </p>
      ) : null}
    </div>
  );
}

function NameField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  const id = useId();
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const input = event.currentTarget;
    const pasted = pastePostName(
      input.value,
      input.selectionStart ?? input.value.length,
      input.selectionEnd ?? input.value.length,
      event.clipboardData.getData("text/plain"),
    );
    // written to the element first, so the caret lands after the pasted text and not at the end
    input.value = pasted.value;
    input.setSelectionRange(pasted.caret, pasted.caret);
    onChange(pasted.value);
  };
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{m.trade_composer_name_label()}</Label>
      {/* no maxLength: it counts UTF-16 units, so it would stop an emoji name at half its length */}
      <Input
        id={id}
        autoComplete="off"
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(clipPostName(event.target.value))}
        onPaste={paste}
      />
      <p id={`${id}-hint`} className="text-muted-foreground text-xs text-pretty">
        {m.trade_composer_name_hint()}
      </p>
    </div>
  );
}

function DescriptionField({
  value,
  onChange,
}: {
  value: string;
  onChange: (text: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{m.trade_composer_description_label()}</Label>
      <Textarea
        id={id}
        rows={3}
        maxLength={5000}
        aria-describedby={`${id}-hint`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-hint`} className="text-muted-foreground text-xs text-pretty">
        {m.trade_composer_description_hint()}
      </p>
    </div>
  );
}

/** Swap, Sell or Buy as one segmented choice, with the picked one's description beneath. */
function KindSegment({
  kind,
  onChange,
}: {
  kind: PostKind | null;
  onChange: (kind: PostKind) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <span id={`${id}-label`} className="text-sm font-medium">
        {m.trade_composer_kind_label()}
      </span>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={kind ? `${id}-desc` : undefined}
        value={kind ?? ""}
        onValueChange={(next) => {
          const picked = POST_KINDS.find((item) => item === next);
          if (picked) onChange(picked);
        }}
        className="grid grid-cols-3 gap-1.5"
      >
        {POST_KINDS.map((item) => (
          <RadioPrimitive.Root
            key={item}
            value={item}
            className={cn(
              "focus-visible:ring-ring focus-visible:ring-offset-background hover:bg-muted flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              // the light wash at full strength drops the tag inside it under 4.5:1
              "data-checked:border-accent-solid data-checked:bg-accent/60 dark:data-checked:bg-accent",
            )}
          >
            <span className="text-sm font-medium">{KIND_LABEL[item]()}</span>
            <TagBadge tag={KIND_TAG[item]} />
          </RadioPrimitive.Root>
        ))}
      </RadioGroup>
      <p id={`${id}-desc`} className="text-muted-foreground min-h-8 text-xs text-pretty">
        {kind ? KIND_DESC[kind]() : m.trade_composer_kind_prompt()}
      </p>
    </div>
  );
}

/** Post, or Save on Edit post; disabled until the kind's lists are picked. */
export function PostButton({
  editing,
  disabled,
  pending,
  onPost,
  className,
}: {
  editing: boolean;
  disabled: boolean;
  pending: boolean;
  onPost: () => void;
  className?: string;
}) {
  return (
    <Button size="lg" className={className} disabled={disabled} loading={pending} onClick={onPost}>
      {editing ? m.common_actions_save() : m.trade_composer_post()}
    </Button>
  );
}
