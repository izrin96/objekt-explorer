import type { PlanList, PostKind, PostPlan } from "@repo/api/schemas/trade-post";
import { POST_KINDS } from "@repo/api/schemas/trade-post";
import type { UseQueryResult } from "@tanstack/react-query";
import { type ClipboardEvent, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioPrimitive } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { EditListDialog } from "@/features/list/edit-list-dialog";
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

type FieldRead = Pick<UseQueryResult, "data" | "isError" | "refetch">;

export function ComposerSettings({
  lists,
  choice,
  onChoice,
  request,
  plan,
  drafts,
  onDraft,
  name,
  nameRead,
  onName,
  description,
  descriptionRead,
  descriptionFrom,
  onDescription,
  className,
}: {
  lists: PlanList[];
  choice: Choice;
  onChoice: (next: Choice) => void;
  request: PostInput | null;
  plan: PostPlan | null;
  drafts: SideDrafts;
  onDraft: (role: Slot, patch: Partial<SideDraft>) => void;
  name: string;
  nameRead: FieldRead | undefined;
  onName: (text: string) => void;
  description: string | null;
  descriptionRead: FieldRead | undefined;
  descriptionFrom: { slug: string; name: string } | null;
  onDescription: (text: string) => void;
  className?: string;
}) {
  const kind = choice.kind;
  const side = (slot: Slot) => {
    if (!kind) return null;
    const slug = choice[slot];
    const partner = plan ? pairedPartner(plan, slug, lists) : null;
    return (
      <div key={slot} className="flex min-w-0 flex-col gap-3 empty:hidden">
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
      {kind === null ? null : <NameField value={name} read={nameRead} onChange={onName} />}
      {kind === "swap" ? (
        <>
          {side("have")}
          {side("want")}
          {alsoPayCheck}
        </>
      ) : kind === "sell" ? (
        <>
          {side("sale")}
          <OptionCheck
            label={m.trade_composer_also_swap()}
            hint={choice.alsoSwap ? m.trade_composer_also_swap_hint() : undefined}
            checked={choice.alsoSwap}
            disabled={false}
            onChange={(alsoSwap) => onChoice(withAlsoSwap(choice, alsoSwap))}
          />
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
        <DescriptionField value={description} read={descriptionRead} onChange={onDescription} />
      ) : descriptionFrom !== null ? (
        <DescriptionNote list={descriptionFrom} />
      ) : null}
    </div>
  );
}

function lockUntilRead(read: FieldRead | undefined) {
  if (!read || read.data !== undefined) return {};
  return { disabled: true, placeholder: read.isError ? undefined : m.status_loading() };
}

function readFailed(read: FieldRead | undefined) {
  return read?.isError === true && read.data === undefined;
}

function FieldHint({
  id,
  read,
  children,
}: {
  id: string;
  read: FieldRead | undefined;
  children?: string;
}) {
  if (read && readFailed(read)) {
    return (
      <div id={id} className="text-destructive-foreground flex items-center gap-2 text-xs">
        {m.common_error_loading_data()}
        <Button variant="outline" size="xs" onClick={() => void read.refetch()}>
          {m.common_error_retry()}
        </Button>
      </div>
    );
  }
  return children ? (
    <p id={id} className="text-muted-foreground text-xs text-pretty">
      {children}
    </p>
  ) : null;
}

function NameField({
  value,
  read,
  onChange,
}: {
  value: string;
  read: FieldRead | undefined;
  onChange: (text: string) => void;
}) {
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
        {...lockUntilRead(read)}
      />
      <FieldHint id={`${id}-hint`} read={read}>
        {m.trade_composer_name_hint()}
      </FieldHint>
    </div>
  );
}

function DescriptionField({
  value,
  read,
  onChange,
}: {
  value: string;
  read: FieldRead | undefined;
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
        aria-describedby={readFailed(read) ? `${id}-hint` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...lockUntilRead(read)}
      />
      <FieldHint id={`${id}-hint`} read={read} />
    </div>
  );
}

function DescriptionNote({ list }: { list: { slug: string; name: string } }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  // Safari doesn't focus a clicked button, so the dialog's default return would miss it.
  const button = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
      <p id={id} className="text-muted-foreground min-w-0 text-xs text-pretty wrap-anywhere">
        {m.trade_composer_description_follows({ list: list.name })}
      </p>
      <Button
        ref={button}
        variant="outline"
        size="xs"
        aria-describedby={id}
        onClick={() => setOpen(true)}
      >
        {m.list_edit_title()}
      </Button>
      <EditListDialog
        slug={list.slug}
        open={open}
        onOpenChange={setOpen}
        showTradeLine={false}
        finalFocus={button}
      />
    </div>
  );
}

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
            aria-describedby={item === kind ? `${id}-desc` : undefined}
            className={cn(
              "focus-visible:ring-ring focus-visible:ring-offset-background hover:bg-muted flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-lg border px-2 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-offset-1",
              "data-checked:border-accent-solid data-checked:bg-accent/60 dark:data-checked:bg-accent",
            )}
          >
            <span className="text-sm font-medium">{KIND_LABEL[item]()}</span>
            <TagBadge tag={KIND_TAG[item]} />
          </RadioPrimitive.Root>
        ))}
      </RadioGroup>
      <p id={`${id}-desc`} className="text-muted-foreground min-h-8 text-xs text-pretty">
        {kind ? KIND_DESC[kind]() : null}
      </p>
    </div>
  );
}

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
