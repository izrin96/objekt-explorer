import { SET_COUNT_MAX_COLLECTIONS, WANT_COUNT_MAX } from "@repo/api/schemas/list";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { SwitchRow } from "@/components/shared/switch-row";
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
import { Label } from "@/components/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useSetCount } from "./actions";
import { listFindOptions } from "./queries";
import { countTargets, wantTiles } from "./want-tiles";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  slug: string;
  finalFocus?: () => HTMLElement | null;
};

export function SetCountDialog({ open, onOpenChange, objekts, slug, finalFocus }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <SetCountForm objekts={objekts} slug={slug} onDone={() => onOpenChange(false)} />
      </DialogPopup>
    </Dialog>
  );
}

function SetCountForm({
  objekts,
  slug,
  onDone,
}: Pick<Props, "objekts" | "slug"> & { onDone: () => void }) {
  const id = useId();
  const setCount = useSetCount();
  const list = useQuery(listFindOptions(slug, true));
  const tiles = wantTiles(objekts);
  const [count, setValue] = useState<number | null>(() =>
    Math.min(Math.max(1, ...tiles.map((tile) => tile.length)), WANT_COUNT_MAX),
  );
  const [turnOn, setTurnOn] = useState(false);
  const collections = new Set(tiles.map(([lead]) => lead.slug)).size;
  const tooMany = collections > SET_COUNT_MAX_COLLECTIONS;
  const valid = count !== null && count >= 1 && count <= WANT_COUNT_MAX;
  const unchanged = !turnOn && tiles.every((tile) => tile.length === count);

  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        setCount.mutate(
          {
            slug,
            ...countTargets(tiles),
            count,
            ...(turnOn && { removeOnReceive: true as const }),
          },
          { onSuccess: onDone },
        );
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{m.want_count_set()}</DialogTitle>
        <DialogDescription>
          {m.want_count_desc({ max: formatCount(WANT_COUNT_MAX) })}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor={`${id}-count`}>{m.want_count_label()}</Label>
          <NumberField
            id={`${id}-count`}
            value={count}
            onValueChange={setValue}
            min={1}
            max={WANT_COUNT_MAX}
          >
            <NumberFieldGroup>
              <NumberFieldDecrement aria-label={m.want_count_fewer()} />
              <NumberFieldInput />
              <NumberFieldIncrement aria-label={m.want_count_more()} />
            </NumberFieldGroup>
          </NumberField>
        </div>
        {list.isPending ? (
          <>
            <PendingStatus />
            <Skeleton className="h-4 w-full" />
          </>
        ) : list.data?.removeOnReceive === true ? (
          <p className="text-muted-foreground text-xs text-pretty">{m.want_count_receive_on()}</p>
        ) : list.data ? (
          <SwitchRow
            id={`${id}-receive`}
            label={m.list_remove_on_receive_label()}
            description={turnOn ? m.want_count_receive_on() : m.want_count_receive_off()}
            checked={turnOn}
            onCheckedChange={setTurnOn}
          />
        ) : null}
        {tooMany ? (
          <p id={`${id}-reason`} className="text-muted-foreground text-xs text-pretty">
            {m.want_count_too_many({
              max: formatCount(SET_COUNT_MAX_COLLECTIONS),
              count: formatCount(collections),
            })}
          </p>
        ) : null}
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          type="submit"
          loading={setCount.isPending}
          disabled={tiles.length === 0 || tooMany || !valid || unchanged}
          aria-describedby={tooMany ? `${id}-reason` : undefined}
        >
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </form>
  );
}
