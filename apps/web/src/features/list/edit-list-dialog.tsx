import { startForList } from "@repo/api/schemas/trade-post";
import { followedRatio } from "@repo/api/schemas/trade-ratio";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type RefObject, useState } from "react";

import { DialogLoadPanel } from "@/components/shared/dialog-load-panel";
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
import { Form } from "@/components/ui/form";
import { startAgain } from "@/features/trade/composer/link";
import { useOpenComposer } from "@/features/trade/composer/use-open-composer";
import { usePlanLists } from "@/features/trade/post-plan";
import { myDraftsOptions } from "@/features/trade/queries";
import { TradeLine } from "@/features/trade/trade-line";
import { useUserProfiles } from "@/features/user/hooks";
import { isSameAddress, nicknameParam } from "@/lib/address";
import { type FieldErrors, zodErrors } from "@/lib/form";
import { m } from "@/paraglide/messages";

import { useEditList } from "./actions";
import {
  type ListDraft,
  type ListUrl,
  listDraftSchema,
  type StoredList,
  toDraft,
  toEditInput,
} from "./list-draft";
import { ListForm } from "./list-form";
import { offTradeOpenTo, offTradeSaleOpenTo } from "./list-open-to";
import { listFindOptions } from "./queries";
import { followedWords, ratioSideOf } from "./ratio-text";

export function EditListDialog({
  slug,
  open,
  onOpenChange,
  redirectOnSave = false,
  showTradeLine = true,
  finalFocus,
}: {
  slug: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectOnSave?: boolean;
  showTradeLine?: boolean;
  finalFocus?: RefObject<HTMLElement | null>;
}) {
  const navigate = useNavigate();
  const { data, error } = useQuery(listFindOptions(slug, open));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        {data ? (
          <EditListForm
            list={data}
            showTradeLine={showTradeLine}
            onClose={() => onOpenChange(false)}
            onDone={() => {
              onOpenChange(false);
              if (redirectOnSave) void navigate({ to: "/list/$slug", params: { slug } });
            }}
          />
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="font-display">{m.list_edit_title()}</DialogTitle>
              <DialogDescription>{m.list_edit_description()}</DialogDescription>
            </DialogHeader>
            <DialogLoadPanel error={error} />
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>
                {m.common_modal_close()}
              </DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogPopup>
    </Dialog>
  );
}

function toListUrl(
  list: StoredList,
  profiles: { address: string; nickname: string | null }[],
): ListUrl | undefined {
  const address = list.profileAddress?.toLowerCase();
  if (!address || !list.profileSlug) return undefined;
  const profile = profiles.find((entry) => isSameAddress(entry.address, address));
  return {
    nickname: nicknameParam(address, profile?.nickname),
    profileSlug: list.profileSlug,
    listSlug: list.slug,
  };
}

function postRatioLine({ listType, ratio, post }: StoredList) {
  const side = ratioSideOf(listType);
  const follows = followedRatio(ratio, post);
  return follows === null || side === null
    ? m.trade_line_no_ratio()
    : m.trade_line_ratio({ ratio: followedWords(follows, side) });
}

function EditListForm({
  list,
  showTradeLine,
  onDone,
  onClose,
}: {
  list: StoredList;
  showTradeLine: boolean;
  onDone: () => void;
  onClose: () => void;
}) {
  const profiles = useUserProfiles();
  const planLists = usePlanLists();
  const openComposer = useOpenComposer();
  const queryClient = useQueryClient();
  // read ahead, so the composer opens at once
  useQuery({ ...myDraftsOptions(), enabled: showTradeLine });
  const edit = useEditList();
  const [seed] = useState(() => toDraft(list));
  const [draft, setDraft] = useState<ListDraft>(seed);
  const ratioOnPost = list.post?.onTrade === true && list.post.swap;
  const [errors, setErrors] = useState<FieldErrors>({});
  const storedOpenTo = showTradeLine
    ? offTradeOpenTo({
        listType: list.listType,
        discoverable: list.discoverable,
        matchSale: seed.matchSale,
        matchHave: seed.matchHave,
      })
    : null;
  const storedSaleOpenTo = showTradeLine
    ? offTradeSaleOpenTo({
        listType: list.listType,
        discoverable: list.discoverable,
        isProfileBind: list.isProfileBind,
        takesSwaps: seed.takesSwaps,
      })
    : null;

  return (
    <Form
      className="contents"
      errors={errors}
      onFormSubmit={() => {
        const next = zodErrors(listDraftSchema(), draft);
        setErrors(next);
        if (Object.keys(next).length > 0) return;
        edit.mutate(toEditInput(list.slug, draft, seed.ratio, storedOpenTo, storedSaleOpenTo), {
          onSuccess: onDone,
        });
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{m.list_edit_title()}</DialogTitle>
        <DialogDescription>{m.list_edit_description()}</DialogDescription>
      </DialogHeader>
      <DialogPanel>
        <ListForm
          mode="edit"
          value={draft}
          onChange={setDraft}
          profiles={profiles}
          url={toListUrl(list, profiles)}
          ratioOnPost={ratioOnPost}
          showOpenTo={storedOpenTo !== null || storedSaleOpenTo !== null}
          tradeLine={
            showTradeLine ? (
              <TradeLine
                slug={list.slug}
                ratio={ratioOnPost ? postRatioLine(list) : undefined}
                saveFirst={JSON.stringify(draft) !== JSON.stringify(seed)}
                onCompose={() => {
                  onClose();
                  const start = startForList(planLists, list.slug);
                  void queryClient.fetchQuery(myDraftsOptions()).then(
                    (items) => openComposer(startAgain(start, items)),
                    () => openComposer(start),
                  );
                }}
              />
            ) : null
          }
        />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button type="submit" loading={edit.isPending}>
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </Form>
  );
}
