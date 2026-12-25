import type { ListObjekt } from "@repo/lib/types/objekt";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";

import { useUngroupSets } from "./actions";
import type { SetGroup } from "./set-entries";
import { SetFace } from "./set-face";
import { entrySetLabel, type SetListTerms } from "./set-label";
import { inNameOrder, setNameOf } from "./set-name";
import { ungroupText } from "./ungroup-text";

export function UngroupDialog({
  open,
  onOpenChange,
  sets,
  slug,
  listTerms,
  finalFocus,
  onConfirm,
  onSuccess,
  onError,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sets: readonly SetGroup<ListObjekt>[];
  slug: string;
  listTerms: SetListTerms;
  finalFocus?: () => HTMLElement | boolean | null;
  onConfirm?: () => void;
  onSuccess?: () => void;
  onError?: () => void;
}) {
  const ungroup = useUngroupSets();
  const { title, description, confirm } = ungroupText(sets.map(({ members }) => members[0]!.set!));
  const only = sets.length === 1 ? sets[0]!.members : null;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      finalFocus={finalFocus}
      title={title}
      description={
        <>
          {only ? (
            <SetFace
              className="text-foreground mt-2 mb-3 max-sm:justify-center"
              name={setNameOf(only)}
              label={entrySetLabel(only, listTerms)}
              objekts={inNameOrder(only, ({ slug }) => slug)}
              names={[]}
            />
          ) : null}
          {description}
        </>
      }
      confirmLabel={confirm}
      onConfirm={() => {
        onConfirm?.();
        ungroup.mutate({ slug, setIds: sets.map(({ id }) => id) }, { onSuccess, onError });
      }}
    />
  );
}
