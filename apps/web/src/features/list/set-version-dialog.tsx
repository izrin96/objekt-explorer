import { SET_COUNT_MAX_COLLECTIONS, WANT_COUNT_MAX } from "@repo/api/schemas/list";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useId, useState } from "react";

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
import { Label } from "@/components/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useSetVersion } from "./actions";
import { heldVersions, isHeld, type VersionChoice, versionTargets } from "./set-version";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  /** every entry of the list: the version is the collection's, beyond the ticked tiles */
  entries: readonly ListObjekt[];
  slug: string;
  finalFocus?: () => HTMLElement | boolean | null;
};

export function SetVersionDialog({ open, onOpenChange, finalFocus, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <SetVersionForm {...props} onDone={() => onOpenChange(false)} />
      </DialogPopup>
    </Dialog>
  );
}

function SetVersionForm({
  objekts,
  entries,
  slug,
  onDone,
}: Pick<Props, "objekts" | "entries" | "slug"> & { onDone: () => void }) {
  const id = useId();
  const { slugs, left } = versionTargets(objekts);
  const collectionSlugs = [...new Set(objekts.map((objekt) => objekt.slug))];
  const sendsAll = collectionSlugs.length <= SET_COUNT_MAX_COLLECTIONS;
  const setVersion = useSetVersion(sendsAll ? 0 : left);
  const [initial] = useState(() => heldVersions(slugs, entries));
  const [choice, setChoice] = useState<VersionChoice | null>(initial.choice);
  const [original, setOriginal] = useState<number | null>(initial.counts.original);
  const [reprint, setReprint] = useState<number | null>(initial.counts.reprint);
  const tooMany = slugs.length > SET_COUNT_MAX_COLLECTIONS;
  const overLimit = choice === "both" && (original ?? 0) + (reprint ?? 0) > WANT_COUNT_MAX;
  const counted =
    [original, reprint].every((count) => !!count && Number.isInteger(count)) && !overLimit;
  const valid = choice !== null && (choice !== "both" || counted);
  const unchanged =
    valid && isHeld(slugs, entries, choice, { original: original ?? 0, reprint: reprint ?? 0 });
  const reason = tooMany
    ? m.want_version_too_many({
        max: formatCount(SET_COUNT_MAX_COLLECTIONS),
        count: formatCount(slugs.length),
      })
    : overLimit
      ? m.want_version_both_limit({ max: formatCount(WANT_COUNT_MAX) })
      : null;

  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || reason !== null) return;
        // the others go too: the server leaves them and counts them as skipped
        const target = { slug, collectionSlugs: sendsAll ? collectionSlugs : slugs };
        setVersion.mutate(
          choice === "both"
            ? { ...target, original: original!, reprint: reprint! }
            : { ...target, version: choice === "any" ? null : choice },
          { onSuccess: onDone },
        );
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{m.want_version_set()}</DialogTitle>
        <DialogDescription>{m.want_version_desc()}</DialogDescription>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">
        <RadioGroup
          aria-label={m.filter_version()}
          value={choice ?? ""}
          onValueChange={(next) => setChoice(next as VersionChoice)}
        >
          <Label className="font-normal">
            <Radio value="any" />
            {m.want_version_any()}
          </Label>
          <Label className="font-normal">
            <Radio value="original" />
            {m.objekt_original()}
          </Label>
          <Label className="font-normal">
            <Radio value="reprint" />
            <ReprintChip />
          </Label>
          <Label className="font-normal">
            <Radio value="both" />
            {m.want_version_both()}
          </Label>
        </RadioGroup>
        {choice === "both" ? (
          <div className="grid grid-cols-2 items-end gap-3">
            <CountField
              id={`${id}-original`}
              name={m.objekt_original()}
              label={m.objekt_original()}
              value={original}
              onChange={setOriginal}
            />
            <CountField
              id={`${id}-reprint`}
              name={m.objekt_reprint()}
              label={<ReprintChip />}
              value={reprint}
              onChange={setReprint}
            />
          </div>
        ) : null}
        <p
          id={`${id}-reason`}
          role="status"
          className="text-muted-foreground text-xs text-pretty empty:sr-only"
        >
          {reason}
        </p>
        {left > 0 ? (
          <p className="text-muted-foreground text-xs text-pretty">
            {m.want_version_leaves({ count: formatCount(left) })}
          </p>
        ) : null}
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          type="submit"
          loading={setVersion.isPending}
          disabled={slugs.length === 0 || !valid || reason !== null || unchanged}
          aria-describedby={reason === null ? undefined : `${id}-reason`}
        >
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </form>
  );
}

function CountField({
  id,
  name,
  label,
  value,
  onChange,
}: {
  id: string;
  name: string;
  label: ReactNode;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NumberField id={id} value={value} onValueChange={onChange} min={1} max={WANT_COUNT_MAX}>
        <NumberFieldGroup>
          <NumberFieldDecrement aria-label={`${name}: ${m.want_count_fewer()}`} />
          <NumberFieldInput />
          <NumberFieldIncrement aria-label={`${name}: ${m.want_count_more()}`} />
        </NumberFieldGroup>
      </NumberField>
    </div>
  );
}
