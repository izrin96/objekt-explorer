import { InfoIcon } from "@phosphor-icons/react";
import { type PublicList, takesVersion } from "@repo/api/schemas/list";
import type { ObjektVersion } from "@repo/lib/reprint";
import type { OwnedObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useCallback, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Radio, RadioGroup } from "@/components/ui/radio-group";
import { toastManager } from "@/components/ui/toast";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { useShelfLists, useUserProfiles } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useAddToList } from "./actions";
import { ListPicker } from "./add-to-list-picker";
import { PreviewSection } from "./add-to-list-preview";
import {
  type AddTarget,
  addToListInput,
  currencyChanges,
  isBoundHere,
  isListDisabled,
  isUntransferableCopy,
  pickableCopies,
  pickedCopyCount,
  pickerLists,
  previewRows,
  toggleUnpicked,
  toSource,
  wantVersionOffer,
} from "./add-to-list-source";
import { addedToast, addHint, profileLabel } from "./add-to-list-text";
import { CreateListDialog } from "./create-list-dialog";
import { EMPTY_DRAFT, type ListDraft } from "./list-draft";
import { PriceFields, type PriceValue } from "./price-fields";
import { type OpenAddToList, AddToListContext } from "./use-open-add-to-list";

export type { AddableObjekt } from "./add-to-list-source";

const EMPTY_PRICE: PriceValue = { price: null, isQyop: false, note: "" };

/**
 * One dialog per surface, opened from anywhere under it: a menu closes on click
 * and takes its whole popup subtree — a dialog rendered inside it included.
 */
export function AddToListProvider({
  address,
  sourceList,
  copies,
  copiesPartial = false,
  oneVersion = false,
  children,
}: {
  address?: string;
  sourceList?: string;
  copies?: OwnedObjekt[];
  copiesPartial?: boolean;
  oneVersion?: boolean;
  children: ReactNode;
}) {
  const [target, setTarget] = useState<Omit<AddTarget, "copies" | "copiesPartial" | "oneVersion">>({
    objekts: [],
  });
  const [open, setOpen] = useState(false);

  const openAddToList = useCallback<OpenAddToList>((objekts, options) => {
    if (objekts.length === 0) return;
    setTarget({ objekts, ...options });
    setOpen(true);
  }, []);

  return (
    <AddToListContext value={openAddToList}>
      {children}
      <AddToListDialog
        open={open}
        onOpenChange={setOpen}
        target={{ ...target, copies, copiesPartial, oneVersion }}
        address={address}
        sourceList={sourceList}
      />
    </AddToListContext>
  );
}

type DialogProps = {
  target: AddTarget;
  address?: string;
  sourceList?: string;
};

function AddToListDialog({
  open,
  onOpenChange,
  ...props
}: DialogProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [skipDups, setSkipDups] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDraft, setCreateDraft] = useState<ListDraft | undefined>(undefined);
  const addToList = useAddToList();

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setSlug(null);
            setSkipDups(true);
          }
          onOpenChange(next);
        }}
      >
        <DialogPopup className="max-w-md">
          <AddToListForm
            {...props}
            addToList={addToList}
            slug={slug}
            onSlugChange={setSlug}
            skipDups={skipDups}
            onSkipDupsChange={setSkipDups}
            onCreateList={(draft) => {
              setCreateDraft(draft);
              setCreateOpen(true);
            }}
            onDone={() => onOpenChange(false)}
          />
        </DialogPopup>
      </Dialog>
      <CreateListDialog open={createOpen} onOpenChange={setCreateOpen} initial={createDraft} />
    </>
  );
}

function AddToListForm({
  target,
  address,
  sourceList,
  addToList,
  slug,
  onSlugChange,
  skipDups,
  onSkipDupsChange,
  onCreateList,
  onDone,
}: DialogProps & {
  addToList: ReturnType<typeof useAddToList>;
  slug: string | null;
  onSlugChange: (slug: string | null) => void;
  skipDups: boolean;
  onSkipDupsChange: (skipDups: boolean) => void;
  onCreateList: (draft?: ListDraft) => void;
  onDone: () => void;
}) {
  const { saleOnly, wantOnly } = target;
  const lists = pickerLists(useShelfLists(), saleOnly, wantOnly);
  const profiles = useUserProfiles();
  const [unpicked, setUnpicked] = useState<ReadonlySet<string>>(new Set());
  const [priceValue, setPriceValue] = useState<PriceValue>(EMPTY_PRICE);

  const [version, setVersion] = useState<ObjektVersion | null>(wantOnly?.version ?? null);

  const isDisabled = (list: PublicList) => isListDisabled(list, target, { address, sourceList });

  const selected = lists.find((list) => list.slug === slug && !isDisabled(list));
  const boundTo =
    selected?.isProfileBind === true ? (selected.profileAddress ?? undefined) : undefined;
  const bound = boundTo !== undefined;
  const here = selected !== undefined && isBoundHere(selected, address);
  const isSale = selected?.listType === "sale";
  const versioned =
    selected !== undefined && takesVersion(selected.listType, selected.isProfileBind);

  const profileName = (profileAddress: string) => profileLabel(profiles, profileAddress);

  const pickable = pickableCopies(target, sourceList);
  const picking = here && (pickable.length > 1 || pickable.some(isUntransferableCopy));
  const rows = previewRows(target.objekts, picking ? pickable : []);
  const pickedCount = pickedCopyCount(pickable, unpicked);
  const offer = wantVersionOffer(selected, target.objekts);
  const wanted = offer ? version : null;
  const source = selected
    ? toSource(selected, target, { address, sourceList, unpicked, version: wanted })
    : null;

  const hint = addHint({
    target,
    profile: boundTo === undefined ? null : profileName(boundTo),
    here,
    picking,
    source,
    copies: { total: pickable.length, refused: pickable.filter(isUntransferableCopy).length },
  });

  const pickList = (next: string | null) => {
    if (currencyChanges(lists, selected, next)) setPriceValue((v) => ({ ...v, price: null }));
    onSlugChange(next);
  };

  const toggleSerial = (tokenId: string) =>
    setUnpicked((current) => toggleUnpicked(current, tokenId));

  const submit = () => {
    if (!selected || !source) return;
    const { from, dropped, untransferable } = source;

    addToList.mutate(
      addToListInput({
        slug: selected.slug,
        skipDups: wantOnly ? true : skipDups,
        topUp: wantOnly !== undefined,
        from,
        isSale,
        ...priceValue,
      }),
      {
        onSuccess: (result) => {
          toastManager.add(
            addedToast(
              { ...result, untransferable: (result.untransferable ?? 0) + untransferable },
              {
                listType: selected.listType,
                topUp: wantOnly !== undefined,
                version: wanted,
                dropped,
                owner: selected.profileAddress,
                profileName,
              },
            ),
          );
          onDone();
        },
      },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{m.list_manage_objekt_add_title()}</DialogTitle>
        <DialogDescription>
          {m.filter_selected_count({ count: formatCount(target.objekts.length) })}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel>
        {lists.length === 0 ? (
          <Alert role="status">
            <InfoIcon aria-hidden />
            <AlertDescription>
              <p>
                {saleOnly
                  ? m.list_add_no_sale_list()
                  : wantOnly
                    ? m.list_add_no_want_list()
                    : m.list_manage_objekt_no_list_message()}{" "}
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 underline"
                  onClick={() =>
                    onCreateList(
                      saleOnly
                        ? {
                            ...EMPTY_DRAFT,
                            listType: "sale",
                            isProfileBind: true,
                            profileAddress: saleOnly.profiles?.[0] ?? null,
                          }
                        : wantOnly
                          ? { ...EMPTY_DRAFT, listType: "want" }
                          : undefined,
                    )
                  }
                >
                  {m.list_manage_objekt_create_one_here()}
                </Button>
              </p>
            </AlertDescription>
          </Alert>
        ) : (
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="add-to-list">{m.list_manage_objekt_list_label()}</Label>
              <ListPicker
                lists={lists}
                address={address}
                value={selected?.slug ?? null}
                onValueChange={pickList}
                isDisabled={isDisabled}
                profileName={profileName}
              />
            </div>

            <PreviewSection
              rows={rows}
              unpicked={unpicked}
              onToggle={toggleSerial}
              copyCount={picking ? { picked: pickedCount, total: pickable.length } : null}
              counts={wantOnly?.counts}
              hint={hint}
            />

            {offer ? (
              <div className="flex min-w-0 flex-col gap-1.5">
                <span id="add-to-list-version" className="text-sm font-medium">
                  {m.filter_version()}
                </span>
                <RadioGroup
                  aria-labelledby="add-to-list-version"
                  className="flex-row flex-wrap gap-x-5"
                  value={version ?? "any"}
                  onValueChange={(next) => setVersion(next === "any" ? null : next)}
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
                </RadioGroup>
                {offer.addedAsAny > 0 ? (
                  <span className="text-muted-foreground text-xs text-pretty">
                    {m.want_version_add_any({ count: formatCount(offer.addedAsAny) })}
                  </span>
                ) : null}
              </div>
            ) : null}

            {isSale && selected && (
              <div className="flex min-w-0 flex-col gap-3">
                <PriceFields
                  currency={selected.currency ?? ""}
                  value={priceValue}
                  onChange={setPriceValue}
                  noteHint={
                    <span className="text-muted-foreground text-xs text-pretty">
                      {versioned && !skipDups
                        ? m.list_add_price_hint_same()
                        : m.list_add_price_hint()}
                    </span>
                  }
                />
              </div>
            )}

            {wantOnly ? (
              <span className="text-muted-foreground text-xs text-pretty">
                {m.grids_want_raise_hint()}
              </span>
            ) : !bound ? (
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="add-to-list-skip-dups" className="font-normal">
                  <Checkbox
                    id="add-to-list-skip-dups"
                    checked={skipDups}
                    onCheckedChange={(checked) => onSkipDupsChange(checked)}
                  />
                  {m.list_manage_objekt_skip_dups_label()}
                </Label>
                <span className="text-muted-foreground ps-6.5 text-xs text-pretty sm:ps-6">
                  {m.list_manage_objekt_skip_dups_desc()}
                </span>
              </div>
            ) : null}
          </div>
        )}
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button disabled={!source} loading={addToList.isPending} onClick={submit}>
          {m.list_manage_objekt_add_button()}
        </Button>
      </DialogFooter>
    </>
  );
}
