import { type FollowedRatio, ownRatioOf } from "@repo/api/schemas/trade-ratio";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useState } from "react";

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
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useSetRatio } from "./actions";
import { RatioField } from "./ratio-field";
import { followedWords, highestOwn, type RatioSide } from "./ratio-text";
import { wantCellKey } from "./want-tiles";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  slug: string;
  side: RatioSide;
  follows: FollowedRatio;
  finalFocus?: () => HTMLElement | null;
};

export function SetRatioDialog({
  open,
  onOpenChange,
  objekts,
  slug,
  side,
  follows,
  finalFocus,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <SetRatioForm
          objekts={objekts}
          slug={slug}
          side={side}
          follows={follows}
          onDone={() => onOpenChange(false)}
        />
      </DialogPopup>
    </Dialog>
  );
}

function SetRatioForm({
  objekts,
  slug,
  side,
  follows,
  onDone,
}: Omit<Props, "open" | "onOpenChange" | "finalFocus"> & { onDone: () => void }) {
  const setRatio = useSetRatio();
  const [typed, setTyped] = useState<number | null>(() => highestOwn(objekts, follows));
  const ratio = ownRatioOf(typed, follows);
  const unchanged = objekts.every((objekt) => ownRatioOf(objekt.ratio ?? null, follows) === ratio);
  const tiles = side === "want" ? new Set(objekts.map(wantCellKey)).size : objekts.length;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{m.ratio_set_title()}</DialogTitle>
        <DialogDescription>
          {objekts.length === 1
            ? m.objekt_count_single()
            : m.objekt_count_multiple({ count: formatCount(objekts.length) })}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <RatioField
          side={side}
          subject={tiles === 1 ? "one" : "each"}
          value={typed}
          onChange={setTyped}
          hint={
            follows === null ? undefined : m.ratio_follow({ ratio: followedWords(follows, side) })
          }
        />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          loading={setRatio.isPending}
          disabled={objekts.length === 0 || unchanged}
          onClick={() =>
            setRatio.mutate(
              { slug, entryIds: objekts.map((objekt) => objekt.entryId), ratio },
              { onSuccess: onDone },
            )
          }
        >
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </>
  );
}
