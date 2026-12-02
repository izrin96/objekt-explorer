import { useQuery } from "@tanstack/react-query";
import { type ComponentProps, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListLabel } from "@/features/list/list-label";
import { useShelfLists } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { orpc } from "@/lib/orpc";
import { m } from "@/paraglide/messages";

import { useCopyInto } from "../actions";

/**
 * Copy from a list…: adds one of the viewer's lists to a side's list, with the counts first. It
 * adds and never replaces, and the side's own settings stay.
 */
export function CopyIntoDialog({
  slug,
  open,
  onOpenChange,
  finalFocus,
}: {
  /** the side's list the copy goes into; null while the side has none */
  slug: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** opened from code, not a trigger, so the caller says where focus goes back to */
  finalFocus?: ComponentProps<typeof DialogPopup>["finalFocus"];
}) {
  const id = useId();
  const lists = useShelfLists();
  const [source, setSource] = useState<string | null>(null);
  const copy = useCopyInto();
  const { data: preview } = useQuery(
    orpc.list.copyIntoPreview.queryOptions({
      input: { slug: slug ?? "", sourceSlug: source ?? "" },
      enabled: open && slug !== null && source !== null,
      // the source's entries change without invalidating this
      staleTime: 0,
    }),
  );

  const change = (next: boolean) => {
    if (!next) setSource(null);
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle className="font-display">{m.trade_composer_copy_into_title()}</DialogTitle>
          <DialogDescription>{m.trade_composer_copy_into_desc()}</DialogDescription>
          <div className="mt-2 flex min-w-0 flex-col gap-1.5">
            <Label htmlFor={id}>{m.trade_composer_copy_from()}</Label>
            <Select value={source} onValueChange={(next: string | null) => setSource(next)}>
              <SelectTrigger id={id} className="min-w-0">
                <SelectValue>
                  {(next: string | null) => {
                    const list = lists.find((item) => item.slug === next);
                    return list ? (
                      <ListLabel name={list.name} type={list.listType} />
                    ) : (
                      m.list_manage_objekt_list_placeholder()
                    );
                  }}
                </SelectValue>
              </SelectTrigger>
              <SelectPopup>
                {lists
                  .filter((list) => list.slug !== slug)
                  .map((list) => (
                    <SelectItem key={list.slug} value={list.slug} label={list.name}>
                      <ListLabel name={list.name} type={list.listType} />
                    </SelectItem>
                  ))}
              </SelectPopup>
            </Select>
          </div>
          {/* mounted empty so the counts, once they arrive, are announced */}
          <p role="status" className="text-muted-foreground text-xs text-pretty empty:sr-only">
            {preview
              ? (preview.unit === "copies"
                  ? m.trade_composer_copy_into_counts_copies
                  : m.trade_composer_copy_into_counts_collections)({
                  carried: formatCount(preview.carried),
                  leftOut: formatCount(preview.leftOut),
                  skipped: formatCount(preview.skipped),
                })
              : null}
          </p>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
          <Button
            disabled={slug === null || source === null || preview === undefined}
            loading={copy.isPending}
            onClick={() => {
              if (slug === null || source === null) return;
              // per call, so a dialog closed while the copy is in flight does nothing more
              copy.mutate({ slug, sourceSlug: source }, { onSuccess: () => change(false) });
            }}
          >
            {m.trade_composer_copy_into_action()}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
