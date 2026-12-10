import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import { useDeletePost } from "./actions";

export function DeletePostDialog({
  slug,
  sides,
  followed,
  open,
  onOpenChange,
  onDeleted,
}: {
  slug: string;
  sides: number;
  followed: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const deletePost = useDeletePost();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.trade_delete_post_title()}</AlertDialogTitle>
          <AlertDialogDescription>
            {followed === 0
              ? m.trade_delete_post_desc()
              : followed >= sides
                ? m.trade_delete_post_desc_lists_only()
                : m.trade_delete_post_desc_follows()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>
            {m.common_modal_cancel()}
          </AlertDialogClose>
          <Button
            variant="destructive"
            loading={deletePost.isPending}
            onClick={() =>
              deletePost.mutate(
                { slug },
                {
                  onSuccess: () => {
                    onOpenChange(false);
                    onDeleted?.();
                  },
                },
              )
            }
          >
            {m.trade_delete_post()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
