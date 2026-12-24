import { useMutation } from "@tanstack/react-query";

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
import { toastManager } from "@/components/ui/toast";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { downloadFile } from "@/lib/download";
import { orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

export function ExportListDialog({
  slug,
  open,
  onOpenChange,
}: {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { selectedArtistIds } = useCosmoArtist();
  const exportList = useMutation(
    orpc.list.export.mutationOptions({
      onSuccess: (file) => {
        downloadFile(file);
        onOpenChange(false);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.common_export_error(),
          description: refusalText(error),
        });
      },
    }),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display">{m.common_export_title()}</DialogTitle>
          <DialogDescription>{m.common_export_description()}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
          <Button
            loading={exportList.isPending}
            onClick={() => exportList.mutate({ slug, artist: selectedArtistIds })}
          >
            {m.common_actions_export()}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
