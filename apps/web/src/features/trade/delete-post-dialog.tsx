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

/**
 * Delete post for a post made without lists, or a draft: any of its lists' slugs names it. It
 * deletes the post's objekts and rules too, so it asks first.
 */
export function DeletePostDialog({
  slug,
  open,
  onOpenChange,
  onDeleted,
}: {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** after the post is gone; the dialog closes itself */
  onDeleted?: () => void;
}) {
  const deletePost = useDeletePost();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup>
        <AlertDialogHeader>
          <AlertDialogTitle>{m.trade_delete_post_title()}</AlertDialogTitle>
          <AlertDialogDescription>{m.trade_delete_post_desc()}</AlertDialogDescription>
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
