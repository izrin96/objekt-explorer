import { copyMode } from "@repo/api/schemas/list-copy";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { DialogLoadPanel } from "@/components/shared/dialog-load-panel";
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
import { formatCount } from "@/lib/number";
import type { client } from "@/lib/orpc";
import { orpc } from "@/lib/orpc";
import { m } from "@/paraglide/messages";

import { useCopyList } from "./actions";
import { toCopyDraft } from "./copy-draft";
import { type ListDraft, listDraftSchema, toCreateInput } from "./list-draft";
import { ListForm } from "./list-form";
import { listFindOptions } from "./queries";

type StoredList = Awaited<ReturnType<typeof client.list.find>>;

export function CopyListDialog({
  slug,
  open,
  onOpenChange,
}: {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, error } = useQuery(listFindOptions(slug, open));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">{m.list_copy_title()}</DialogTitle>
          <DialogDescription>{m.list_create_list_type_desc()}</DialogDescription>
        </DialogHeader>
        {data ? (
          <CopyListForm key={slug} list={data} onDone={() => onOpenChange(false)} />
        ) : (
          <>
            <DialogLoadPanel error={error} />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                {m.common_modal_close()}
              </DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogPopup>
    </Dialog>
  );
}

function CopyListForm({ list, onDone }: { list: StoredList; onDone: () => void }) {
  const profiles = useUserProfiles();
  const copy = useCopyList();
  const [draft, setDraft] = useState<ListDraft>(() => toCopyDraft(list, { profiles }));
  const [errors, setErrors] = useState<FieldErrors>({});

  const { listType, isProfileBind, profileAddress } = toCreateInput(draft);
  const needsPreview = copyMode(list, { listType, isProfileBind, profileAddress }) !== "rows";
  const { data: preview } = useQuery(
    orpc.list.copyPreview.queryOptions({
      input: { sourceSlug: list.slug, listType, isProfileBind, profileAddress },
      enabled: needsPreview,
      staleTime: 0,
    }),
  );

  return (
    <Form
      className="contents"
      errors={errors}
      onFormSubmit={() => {
        const next = zodErrors(listDraftSchema(), draft);
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        copy.mutate(
          { ...toCreateInput(draft), sourceSlug: list.slug },
          {
            onSuccess: onDone,
          },
        );
      }}
    >
      <DialogPanel>
        <ListForm
          mode="create"
          value={draft}
          onChange={setDraft}
          profiles={profiles}
          showOpenTo
          notice={
            // mounted empty so the text, once it arrives, is announced
            <div
              role="status"
              className="text-muted-foreground flex flex-col gap-1 text-xs text-pretty empty:sr-only"
            >
              {needsPreview && preview ? (
                <>
                  <p>
                    {(preview.unit === "copies"
                      ? m.list_copy_hint_copies
                      : m.list_copy_hint_collections)({
                      carried: formatCount(preview.carried),
                      leftOut: formatCount(preview.leftOut),
                    })}
                  </p>
                  {preview.sets ? (
                    <p>{m.list_set_copy_kept({ count: formatCount(preview.sets) })}</p>
                  ) : null}
                  {preview.loosened ? (
                    <p>{m.list_set_copy_loose({ count: formatCount(preview.loosened) })}</p>
                  ) : null}
                </>
              ) : null}
            </div>
          }
        />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button type="submit" loading={copy.isPending}>
          {m.common_actions_create()}
        </Button>
      </DialogFooter>
    </Form>
  );
}
