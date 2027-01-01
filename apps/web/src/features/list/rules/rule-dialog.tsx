import {
  type ListRuleDef,
  type ListRuleInput,
  ruleHasEditions,
  RULE_EDITIONS,
} from "@repo/api/schemas/list-rule";
import { type FollowedRatio, ownRatioOf } from "@repo/api/schemas/trade-ratio";
import type { ValidArtist } from "@repo/cosmo/types/common";
import { seasonHasReprints } from "@repo/lib/reprint";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDeferredValue, useId, useState } from "react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { toastManager } from "@/components/ui/toast";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { FilterToggle } from "@/features/filters/filter-toggle";
import { versionName } from "@/features/objekt/reprint";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { client, orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

import { RatioField } from "../ratio-field";
import { RULE_KEYS } from "./queries";
import {
  ANY,
  artistPatch,
  classesOf,
  classOptions,
  collectionDigits,
  editionLabel,
  fromRule,
  kindPatch,
  newDraft,
  previewIsCurrent,
  type RuleDraft,
  seasonOptions,
  seasonPatch,
  seasonsOf,
  toggle,
  toInput,
  togglePrio,
} from "./rule-draft";
import { ChipGroup, RuleKindRadio, RuleSelect } from "./rule-fields";
import { RulePreview } from "./rule-preview";
import { useFocusAfterDone } from "./use-focus-after-done";
import { versionWord } from "./words";

export function RuleDialog({
  slug,
  listName,
  follows = null,
  rule,
  open,
  onOpenChange,
  focusAfterDone,
}: {
  slug: string;
  listName: string;
  follows?: FollowedRatio;
  rule?: EditedRule;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  focusAfterDone?: () => HTMLElement | null;
}) {
  const { markDone, finalFocus } = useFocusAfterDone(open, focusAfterDone);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-lg" finalFocus={finalFocus}>
        {open ? (
          <RuleForm
            slug={slug}
            listName={listName}
            follows={follows}
            rule={rule}
            onDone={() => {
              markDone();
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

type EditedRule = { id: number; ratio?: number | null } & ListRuleDef;

const DIALOG_PARTS = {
  Header: DialogHeader,
  Title: DialogTitle,
  Description: DialogDescription,
  Panel: DialogPanel,
  Footer: DialogFooter,
  Close: DialogClose,
};

// oxlint-disable-next-line react/only-export-components -- all components, which Fast Refresh accepts
export const SHEET_PARTS: typeof DIALOG_PARTS = {
  Header: SheetHeader,
  Title: SheetTitle,
  Description: SheetDescription,
  Panel: SheetPanel,
  Footer: SheetFooter,
  Close: SheetClose,
};

export function RuleForm({
  slug,
  listName,
  follows,
  rule,
  withRatio = true,
  parts = DIALOG_PARTS,
  description,
  onDone,
}: {
  slug: string;
  listName: string;
  follows: FollowedRatio;
  rule?: EditedRule;
  withRatio?: boolean;
  parts?: typeof DIALOG_PARTS;
  description?: string;
  onDone: () => void;
}) {
  const { Header, Title, Description, Panel, Footer, Close } = parts;
  const id = useId();
  const queryClient = useQueryClient();
  const { artists, selectedArtists } = useCosmoArtist();
  const artistIds = artists.map((a) => a.id);
  const { data: filterData } = useQuery(orpc.config.getFilterData.queryOptions());

  const [draft, setDraft] = useState<RuleDraft>(() => {
    if (rule) return fromRule(rule, artistIds);
    const artist = selectedArtists[0]?.id ?? artistIds[0]!;
    return newDraft(artist, seasonsOf(filterData, artist));
  });
  const set = (patch: Partial<RuleDraft>) => setDraft((current) => ({ ...current, ...patch }));
  const storedRatio = rule?.ratio ?? null;
  const [typedRatio, setTypedRatio] = useState(() => ownRatioOf(storedRatio, follows));
  const ratio = ownRatioOf(typedRatio, follows);
  const ratioChanged = ratio !== ownRatioOf(storedRatio, follows);

  const seasons = seasonsOf(filterData, draft.artist);
  const classes = classesOf(filterData, draft.artist);
  const members =
    artists.find((a) => a.id === draft.artist)?.artistMembers.map((member) => member.name) ?? [];
  const hasEditions = draft.kind === "set" && ruleHasEditions(draft.artist, draft.cls);

  const input = toInput(draft);
  const deferred = useDeferredValue(input);
  const preview = useQuery(
    orpc.list.previewRule.queryOptions({
      input: { rule: deferred! },
      enabled: deferred !== null,
      placeholderData: keepPreviousData,
      staleTime: 30_000,
    }),
  );
  const current = previewIsCurrent(input, deferred, preview.isPlaceholderData);
  const counts = current ? preview.data : undefined;
  const problem = counts?.problem ?? null;

  const save = useMutation({
    mutationFn: async (next: ListRuleInput) => {
      if (rule) {
        await client.list.updateRule({
          slug,
          ruleId: rule.id,
          rule: next,
          ...(withRatio && ratioChanged && { ratio }),
        });
      } else await client.list.addRule({ slug, rule: next, ...(withRatio && { ratio }) });
    },
    onSuccess: async () => {
      onDone();
      toastManager.add({ type: "success", title: rule ? m.rule_saved() : m.rule_added() });
      await Promise.all(RULE_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
    onError: (error) => {
      toastManager.add({ type: "error", title: m.rule_error(), description: refusalText(error) });
    },
  });

  return (
    <>
      <Header>
        <Title className="font-display">{rule ? m.rule_edit_title() : m.rule_add_title()}</Title>
        <Description>{description ?? m.rule_add_desc({ list: listName })}</Description>
      </Header>
      <Panel className="flex flex-col gap-4">
        <RuleKindRadio
          id={id}
          value={draft.kind}
          onChange={(kind) => set(kindPatch(draft, kind, seasons))}
        />

        {artists.length > 1 ? (
          <RuleSelect
            id={`${id}-artist`}
            label={m.rule_artist()}
            value={draft.artist}
            options={artists.map((a) => ({ value: a.id, label: a.title ?? a.id }))}
            onChange={(artist) =>
              set(
                artistPatch(draft, artist as ValidArtist, {
                  seasons: seasonsOf(filterData, artist),
                  classes: classesOf(filterData, artist),
                }),
              )
            }
          />
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          {draft.kind === "set" ? (
            <RuleSelect
              id={`${id}-class`}
              label={m.rule_class()}
              value={draft.cls ?? ANY}
              options={classOptions(classes)}
              onChange={(cls) => set({ cls: cls === ANY ? null : cls, editions: [] })}
            />
          ) : null}
          <RuleSelect
            id={`${id}-season`}
            label={m.rule_season()}
            value={draft.season ?? ANY}
            options={seasonOptions(draft.kind, seasons)}
            onChange={(season) => set(seasonPatch(draft, season === ANY ? null : season))}
          />
          {draft.kind === "collection" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${id}-no`}>{m.rule_collection_no()}</Label>
              <Input
                id={`${id}-no`}
                inputMode="numeric"
                maxLength={3}
                placeholder="366"
                value={draft.collectionNo}
                onChange={(event) => set({ collectionNo: collectionDigits(event.target.value) })}
              />
            </div>
          ) : null}
        </div>

        {hasEditions ? (
          <ChipGroup label={m.rule_edition()}>
            <FilterToggle
              label={m.rule_any_edition()}
              pressed={draft.editions.length === 0}
              onPressedChange={() => set({ editions: [] })}
            />
            {RULE_EDITIONS.map((edition) => (
              <FilterToggle
                key={edition}
                label={editionLabel(edition)}
                pressed={draft.editions.includes(edition)}
                onPressedChange={() => set({ editions: toggle(draft.editions, edition) })}
              />
            ))}
          </ChipGroup>
        ) : null}

        {seasonHasReprints(draft.artist.toLowerCase(), draft.season) ? (
          <ChipGroup
            label={m.filter_version()}
            note={draft.version === "reprint" ? m.rule_version_rs() : undefined}
          >
            <FilterToggle
              label={m.want_version_any()}
              pressed={draft.version === null}
              onPressedChange={() => set({ version: null })}
            />
            <FilterToggle
              label={m.objekt_original()}
              pressed={draft.version === "original"}
              onPressedChange={() => set({ version: "original" })}
            />
            <FilterToggle
              label={
                <>
                  <ReprintChip decorative />
                  <span className="sr-only">{versionName("RS", "reprint")}</span>
                </>
              }
              pressed={draft.version === "reprint"}
              onPressedChange={() => set({ version: "reprint" })}
            />
          </ChipGroup>
        ) : null}

        {draft.kind === "set" ? (
          <ChipGroup label={m.rule_members()}>
            <FilterToggle
              label={m.rule_any_member()}
              pressed={draft.members.length === 0}
              onPressedChange={() => set({ members: [] })}
            />
            {members.map((member) => (
              <FilterToggle
                key={member}
                label={member}
                pressed={draft.members.includes(member)}
                onPressedChange={() => set({ members: toggle(draft.members, member) })}
              />
            ))}
          </ChipGroup>
        ) : (
          <ChipGroup label={m.rule_prio()} description={m.rule_prio_desc()}>
            {members.map((member) => (
              <FilterToggle
                key={member}
                label={member}
                pressed={draft.prio.includes(member)}
                onPressedChange={() => set({ prio: togglePrio(draft.prio, member) })}
              />
            ))}
          </ChipGroup>
        )}

        <Label
          htmlFor={`${id}-skip`}
          className="flex min-w-0 items-start justify-between gap-3 font-normal"
        >
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium">{m.rule_skip_owned()}</span>
            <span className="text-muted-foreground text-xs text-pretty">
              {draft.version === null
                ? m.rule_skip_owned_desc()
                : m.rule_skip_owned_version({ version: versionWord(draft.version) })}
            </span>
          </span>
          <Switch
            id={`${id}-skip`}
            className="mt-0.5 shrink-0"
            checked={draft.skipOwned}
            onCheckedChange={(skipOwned) => set({ skipOwned })}
          />
        </Label>

        {withRatio ? (
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="text-sm font-medium">{m.ratio_label()}</p>
            <RatioField
              side="want"
              subject="rule"
              value={typedRatio}
              onChange={setTypedRatio}
              follows={follows}
            />
          </div>
        ) : null}

        <RulePreview input={input} counts={counts} pending={preview.isFetching} />
      </Panel>
      <Footer>
        <Close render={<Button variant="outline" />}>{m.common_modal_cancel()}</Close>
        <Button
          loading={save.isPending}
          disabled={input === null || counts === undefined || problem !== null}
          onClick={() => input && save.mutate(input)}
        >
          {rule ? m.rule_save() : m.rule_add()}
        </Button>
      </Footer>
    </>
  );
}
