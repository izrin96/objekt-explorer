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
 * Delete post for any post, or a draft: any of its lists' slugs names it. It deletes the post's
 * own objekts and rules and keeps the lists it follows, so it asks first, saying which.
 */
export function DeletePostDialog({
  slug,
  sides,
  followed,
  open,
  onOpenChange,
  onDeleted,
}: {
  slug: string;
  /** how many sides the post has, and how many of them follow a list */
  sides: number;
  followed: number;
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
