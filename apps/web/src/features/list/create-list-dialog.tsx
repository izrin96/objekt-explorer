import { type RefObject, useState } from "react";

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
import { Form } from "@/components/ui/form";
import { useUserProfiles } from "@/features/user/hooks";
import { type FieldErrors, zodErrors } from "@/lib/form";
import { m } from "@/paraglide/messages";

import { useCreateList } from "./actions";
import { EMPTY_DRAFT, type ListDraft, listDraftSchema, toCreateInput } from "./list-draft";
import { ListForm } from "./list-form";

/** Controlled: one of its triggers is a menu item, and the menu takes its popup with it. */
export function CreateListDialog({
  open,
  onOpenChange,
  initial = EMPTY_DRAFT,
  lockType = false,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: ListDraft;
  lockType?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}) {
  const profiles = useUserProfiles();
  const create = useCreateList();
  const opening: ListDraft = {
    ...initial,
    profileAddress: initial.profileAddress ?? profiles[0]?.address ?? null,
  };
  const [edited, setEdited] = useState<ListDraft | null>(null);
  const draft = edited ?? opening;
  const [errors, setErrors] = useState<FieldErrors>({});

  const change = (next: boolean) => {
    if (!next) {
      setEdited(null);
      setErrors({});
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        <Form
          className="contents"
          errors={errors}
          onFormSubmit={() => {
            const next = zodErrors(listDraftSchema(), draft);
            setErrors(next);
            if (Object.keys(next).length > 0) return;
            const input = toCreateInput(draft);
            create.mutate(input, {
              onSuccess: () => change(false),
            });
          }}
        >
          <DialogHeader>
            <DialogTitle className="font-display">{m.list_create_title()}</DialogTitle>
            <DialogDescription>{m.list_create_list_type_desc()}</DialogDescription>
          </DialogHeader>
          <DialogPanel>
            <ListForm
              mode="create"
              value={draft}
              onChange={setEdited}
              profiles={profiles}
              lockBind={lockType}
              showOpenTo={!lockType}
            />
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>
              {m.common_modal_cancel()}
            </DialogClose>
            <Button type="submit" loading={create.isPending}>
              {m.common_actions_create()}
            </Button>
          </DialogFooter>
        </Form>
      </DialogPopup>
    </Dialog>
  );
}
