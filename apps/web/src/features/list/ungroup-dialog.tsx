import type { ListObjekt } from "@repo/lib/types/objekt";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";

import { useUngroupSets } from "./actions";
import { setIdsOf } from "./set-entries";
import { SetFace } from "./set-face";
import { entrySetLabel, type SetListTerms } from "./set-label";
import { inNameOrder, setNameOf } from "./set-name";
import { ungroupText } from "./ungroup-text";

export function UngroupDialog({
  open,
  onOpenChange,
  members,
  slug,
  listTerms,
  finalFocus,
  onConfirm,
  onSuccess,
  onError,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** every objekt of the sets to take apart, from `setMembersOf` */
  members: readonly ListObjekt[];
  slug: string;
  listTerms: SetListTerms;
  finalFocus?: () => HTMLElement | boolean | null;
  onConfirm?: () => void;
  onSuccess?: () => void;
  onError?: () => void;
}) {
  const ungroup = useUngroupSets();
  const sets = new Map(members.flatMap(({ set }) => (set ? [[set.id, set] as const] : [])));
  const { title, description, confirm } = ungroupText([...sets.values()]);

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      finalFocus={finalFocus}
      title={title}
      description={
        <>
          {sets.size === 1 ? (
            <SetFace
              className="text-foreground mt-2 mb-3 max-sm:justify-center"
              name={setNameOf(members)}
              label={entrySetLabel(members, listTerms)}
              objekts={inNameOrder(members, ({ slug }) => slug)}
              names={[]}
            />
          ) : null}
          {description}
        </>
      }
      confirmLabel={confirm}
      onConfirm={() => {
        onConfirm?.();
        ungroup.mutate({ slug, setIds: setIdsOf(members) }, { onSuccess, onError });
      }}
    />
  );
}
