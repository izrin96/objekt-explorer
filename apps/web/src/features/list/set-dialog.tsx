import { LIST_SETS_MAX, type ListType, SET_SIZE_MAX, SET_SIZE_MIN } from "@repo/api/schemas/list";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useId, useState } from "react";

import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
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
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";
import { useSelection } from "@/stores/selection";

import { useEditSet, useMakeSets } from "./actions";
import { ratioSideOf } from "./ratio-text";
import { hasSet, setsOf } from "./set-entries";
import { SetFace, SetName } from "./set-face";
import {
  currencyOf,
  entrySetLabel,
  memberSetLabel,
  memberWants,
  type SetListTerms,
  setListTerms,
} from "./set-label";
import { inNameOrder, objektNames, setNameOf } from "./set-name";
import { validAsks } from "./set-terms";
import { SetTermsField } from "./set-terms-field";
import { hasSplitChoice, type Split, splitByMember, type SplitWay, startWay } from "./split-sets";
import { withoutUntransferable } from "./untransferable";

export type SetDialogMode = "make" | "edit";

const LOOSE_NAMED = 12;

type FormProps = {
  id: string;
  objekts: ListObjekt[];
  slug: string;
  sale: boolean;
  listTerms: SetListTerms;
  onSaved: () => void;
};

export function SetDialog({
  open,
  onOpenChange,
  mode,
  objekts,
  wholeList,
  slug,
  listType,
  follows,
  currency,
  finalFocus,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: SetDialogMode;
  objekts: ListObjekt[];
  wholeList: readonly ListObjekt[] | undefined;
  slug: string;
  listType: ListType;
  follows: FollowedRatio;
  currency: string | null;
  finalFocus?: () => HTMLElement | boolean | null;
  onSaved?: () => void;
}) {
  const id = useId();
  const sale = listType === "sale";
  const form: FormProps = {
    id,
    objekts,
    slug,
    sale,
    listTerms: setListTerms({ side: ratioSideOf(listType), currency, follows }),
    onSaved: () => {
      onSaved?.();
      onOpenChange(false);
    },
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        className="max-w-sm"
        finalFocus={finalFocus}
        // the status lines are there as it opens, so a live region alone would not read them
        aria-describedby={`${id}-desc ${id}-status`}
      >
        {mode === "edit" ? <EditSet {...form} wholeList={wholeList} /> : <MakeSets {...form} />}
      </DialogPopup>
    </Dialog>
  );
}

function SetForm({
  id,
  title,
  submitLabel,
  pending,
  blocked,
  onSubmit,
  children,
}: {
  id: string;
  title: string;
  submitLabel: string;
  pending: boolean;
  blocked: boolean;
  onSubmit: () => void;
  children: ReactNode;
}) {
  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!blocked) onSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{title}</DialogTitle>
        <DialogDescription id={`${id}-desc`}>{m.list_set_desc()}</DialogDescription>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">{children}</DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          type="submit"
          loading={pending}
          disabled={blocked}
          aria-describedby={`${id}-status`}
        >
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

function MakeSets({ id, objekts, slug, sale, listTerms, onSaved }: FormProps) {
  const make = useMakeSets();
  const clearSelection = useSelection((s) => s.clear);
  const [terms, setTerms] = useState({ price: null as number | null, asks: null as number | null });

  const usable = withoutUntransferable(objekts);
  const leftOut = objekts.length - usable.length;
  const split = splitByMember(usable);
  const choice = hasSplitChoice(split);
  const tooBig = usable.length > SET_SIZE_MAX;
  const [way, setWay] = useState(choice ? startWay(usable.length, split) : "one");

  const byEntry = new Map(usable.map((objekt) => [objekt.entryId, objekt]));
  const sets =
    way === "member"
      ? split.sets.map(({ entryIds }) => entryIds.map((entryId) => byEntry.get(entryId)!))
      : tooBig || usable.length < SET_SIZE_MIN
        ? []
        : [usable];
  const names = sets.map(setNameOf);
  const tooMany = sets.length > LIST_SETS_MAX;
  const maxText = m.list_set_max({ max: formatCount(SET_SIZE_MAX) });

  return (
    <SetForm
      id={id}
      title={m.list_set_make()}
      submitLabel={
        sets.length === 0
          ? m.list_set_make()
          : sets.length === 1
            ? m.list_set_make_one()
            : m.list_set_make_some({ count: formatCount(sets.length) })
      }
      pending={make.isPending}
      blocked={sets.length === 0 || tooMany || !validAsks(terms.asks)}
      onSubmit={() =>
        make.mutate(
          {
            slug,
            sets: sets.map((members) => ({ entryIds: members.map(({ entryId }) => entryId) })),
            ...terms,
          },
          {
            onSuccess: () => {
              clearSelection();
              onSaved();
            },
          },
        )
      }
    >
      {choice ? (
        <div className="flex flex-col gap-2">
          <span id={`${id}-choice`} className="text-sm font-medium">
            {m.list_set_choice()}
          </span>
          <RadioGroup
            aria-labelledby={`${id}-choice`}
            value={way}
            onValueChange={(next: SplitWay) => setWay(next)}
            className="gap-2"
          >
            <Way value="one" disabled={tooBig} note={tooBig ? maxText : undefined}>
              {m.list_set_choice_one({ count: formatCount(usable.length) })}
            </Way>
            <Way value="member">{m.list_set_choice_member()}</Way>
          </RadioGroup>
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        {sets.length > 0 ? (
          <FadeScrollArea className="max-h-44">
            <ul aria-label={m.list_set_heading()} className="flex flex-col gap-2 pe-2.5">
              {sets.map((members, i) => (
                <li key={members[0]!.entryId} className="flex min-w-0 flex-col">
                  <span className="text-sm font-medium text-pretty wrap-anywhere">
                    <SetName>{names[i]!}</SetName>
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {memberSetLabel(members, { size: members.length, ...terms }, listTerms)}
                  </span>
                </li>
              ))}
            </ul>
          </FadeScrollArea>
        ) : null}
        <div
          id={`${id}-status`}
          role="status"
          className="flex flex-col gap-1.5 text-sm text-pretty empty:sr-only"
        >
          {way !== "one" ? <SplitNotes split={split} /> : null}
          {leftOut > 0 ? <p>{m.list_set_left_out({ count: formatCount(leftOut) })}</p> : null}
          {tooBig && !choice ? <p>{maxText}</p> : null}
          {tooMany ? <p>{m.list_set_refused_many({ max: formatCount(LIST_SETS_MAX) })}</p> : null}
        </div>
      </div>
      <SetTermsField
        id={`${id}-terms`}
        sale={sale}
        currency={currencyOf(listTerms)}
        terms={terms}
        onChange={setTerms}
        several={sets.length > 1}
      >
        <p>{sale ? m.list_set_price_hint() : m.list_set_asks_hint()}</p>
      </SetTermsField>
    </SetForm>
  );
}

function Way({
  value,
  disabled,
  note,
  children,
}: {
  value: string;
  disabled?: boolean;
  note?: string;
  children: ReactNode;
}) {
  return (
    <Field disabled={disabled} className="w-full flex-row items-start gap-2.5">
      <Radio value={value} disabled={disabled} className="mt-0.5" />
      <FieldLabel className="min-w-0 flex-col items-start gap-0.5 font-normal">
        {children}
        {note ? <FieldDescription render={<span />}>{note}</FieldDescription> : null}
      </FieldLabel>
    </Field>
  );
}

function SplitNotes({ split: { sets, loose, drop } }: { split: Split<ListObjekt> }) {
  const { getArtist } = useCosmoArtist();
  const artist = drop?.artist && (getArtist(drop.artist)?.title ?? drop.artist);
  return (
    <>
      {sets.length === 0 ? <p>{m.list_set_split_none()}</p> : null}
      {loose.length > 0 ? (
        <p>{m.list_set_split_loose({ objekts: objektNames(loose, LOOSE_NAMED) })}</p>
      ) : null}
      {drop ? (
        <p>
          {m.list_set_split_drop({
            number: artist ? `${artist} ${drop.number}` : drop.number,
            members: formatCount(drop.members),
            sets: formatCount(drop.sets),
          })}
        </p>
      ) : null}
    </>
  );
}

function EditSet({
  id,
  objekts,
  wholeList,
  slug,
  sale,
  listTerms,
  onSaved,
}: FormProps & { wholeList: readonly ListObjekt[] | undefined }) {
  const edit = useEditSet();
  const set = objekts.find((objekt) => objekt.set)?.set;
  const [terms, setTerms] = useState({ price: set?.price ?? null, asks: set?.asks ?? null });

  const members = set ? (setsOf(wholeList ?? [], [{ set }])[0]?.members ?? []) : [];
  const blank = set ? memberWants(members, { ...set, asks: null }, listTerms) : null;

  return (
    <SetForm
      id={id}
      title={m.list_set_edit()}
      submitLabel={m.common_actions_save()}
      pending={edit.isPending}
      blocked={!set || !hasSet(wholeList, set.id) || !validAsks(terms.asks)}
      onSubmit={() => {
        if (set) edit.mutate({ slug, setId: set.id, ...terms }, { onSuccess: onSaved });
      }}
    >
      {members.length > 0 ? (
        <SetFace
          name={setNameOf(members)}
          label={entrySetLabel(members, listTerms)}
          objekts={inNameOrder(members, ({ slug }) => slug)}
        />
      ) : null}
      <SetTermsField
        id={`${id}-terms`}
        sale={sale}
        currency={currencyOf(listTerms)}
        terms={terms}
        onChange={setTerms}
      >
        <p>{sale ? m.list_set_price_hint() : m.list_set_asks_hint()}</p>
        {blank !== null ? <p>{m.list_set_asks_blank({ count: formatCount(blank) })}</p> : null}
      </SetTermsField>
    </SetForm>
  );
}
