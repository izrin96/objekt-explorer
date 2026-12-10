import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { orpc } from "@/lib/orpc";
import { errorReason } from "@/lib/orpc-error";
import { m } from "@/paraglide/messages";

import { modErrorText } from "./error-text";
import { ReasonDialog, ReasonForm } from "./reason-dialog";

export function RevokeButton({ sanctionId, label }: { sanctionId: number; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-label={m.mod_revoke_name({ sanction: label })}
        onClick={() => setOpen(true)}
      >
        {m.mod_revoke()}
      </Button>
      <ReasonDialog open={open} onOpenChange={setOpen}>
        <RevokeForm sanctionId={sanctionId} label={label} onDone={() => setOpen(false)} />
      </ReasonDialog>
    </>
  );
}

function RevokeForm({
  sanctionId,
  label,
  onDone,
}: {
  sanctionId: number;
  label: string;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const revoke = useMutation(
    orpc.moderation.revoke.mutationOptions({
      onSuccess: () => {
        onDone();
        toastManager.add({ type: "success", title: m.mod_revoke_success() });
      },
      onError: (error) => {
        if (errorReason(error).reason !== "not_active") return;
        onDone();
        toastManager.add({ type: "info", title: m.mod_revoke_not_active() });
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: orpc.moderation.key() }),
    }),
  );

  return (
    <ReasonForm
      title={m.mod_revoke_title({ sanction: label })}
      description={m.mod_revoke_description()}
      submitLabel={m.mod_revoke()}
      pending={revoke.isPending}
      error={revoke.isError ? modErrorText(revoke.error) : null}
      onSubmit={(reason) => revoke.mutate({ sanctionId, reason })}
    />
  );
}
