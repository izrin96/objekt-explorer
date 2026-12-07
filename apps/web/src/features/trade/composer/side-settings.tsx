import type { PlanList } from "@repo/api/schemas/trade-post";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId, useState } from "react";

import { SwitchRow } from "@/components/shared/switch-row";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEditList } from "@/features/list/actions";
import { profileLabel, toDraft, toEditInput } from "@/features/list/list-draft";
import { listFindOptions } from "@/features/list/queries";
import { useUserProfiles } from "@/features/user/hooks";
import { displayNickname, isSameAddress } from "@/lib/address";
import { m } from "@/paraglide/messages";

import { SLOT_HEADING, type Slot } from "../post-kind-text";
import { CURRENCY_RE, type SideDraft, sideProfile } from "./side-draft";

type Profiles = ReturnType<typeof useUserProfiles>;

/** What a side's fields edit: a draft, or the stored list behind a started side. */
type SideValue = SideDraft & { started: boolean };

function SideHeading({ role, id }: { role: Slot; id: string }) {
  return (
    <h3 id={id} className="text-sm font-medium">
      {SLOT_HEADING[role]()}
    </h3>
  );
}

/**
 * One side's settings in the composer's column. A side that follows a list says which;
 * a side of a new post shows its settings: held in page state until the side starts, then saved
 * to the list as they change.
 */
export function SideSettings({
  role,
  slug,
  list,
  draft,
  onDraft,
}: {
  role: Slot;
  slug: string | null;
  /** the side's list, when it has one */
  list: PlanList | undefined;
  draft: SideDraft;
  onDraft: (patch: Partial<SideDraft>) => void;
}) {
  const id = useId();
  if (slug !== null && list && !list.postOnly) {
    return (
      <section aria-labelledby={id} className="flex min-w-0 flex-col gap-1.5">
        <SideHeading role={role} id={id} />
        <p className="text-sm break-words">{m.trade_composer_follows({ list: list.name })}</p>
      </section>
    );
  }
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <SideHeading role={role} id={id} />
      {slug === null ? (
        <SideFields role={role} value={{ ...draft, started: false }} onChange={onDraft} />
      ) : (
        <StartedSideFields role={role} slug={slug} />
      )}
    </section>
  );
}

/** A started side's settings, read from its list and saved to it as they change. */
function StartedSideFields({ role, slug }: { role: Slot; slug: string }) {
  const { data: stored } = useQuery(listFindOptions(slug, true));
  const edit = useEditList();
  if (!stored) return null;
  const save = (patch: Partial<SideDraft>) =>
    edit.mutate(toEditInput(slug, { ...toDraft(stored), ...patch }, stored.ratio ?? null));
  return (
    <SideFields
      role={role}
      value={{
        profileAddress: stored.profileAddress,
        currency: stored.currency ?? "",
        hideSerial: stored.hideSerial,
        removeOnReceive: stored.removeOnReceive,
        // `list.edit` keeps a bound list's address
        started: true,
      }}
      pending={edit.isPending}
      onChange={save}
    />
  );
}

function SideFields({
  role,
  value,
  pending = false,
  onChange,
}: {
  role: Slot;
  value: SideValue;
  pending?: boolean;
  onChange: (patch: Partial<SideDraft>) => void;
}) {
  const id = useId();
  const profiles = useUserProfiles();
  if (role === "want") {
    return (
      <SwitchRow
        id={`${id}-remove`}
        label={m.list_remove_on_receive_label()}
        description={m.trade_composer_remove_on_receive_desc()}
        checked={value.removeOnReceive}
        disabled={pending}
        onCheckedChange={(removeOnReceive) => onChange({ removeOnReceive })}
      />
    );
  }
  if (profiles.length === 0) {
    return (
      <p className="text-muted-foreground text-xs text-pretty">
        {role === "sale"
          ? m.trade_composer_sale_needs_profile()
          : m.trade_composer_have_needs_profile()}{" "}
        <Link to="/account/profiles" className="text-foreground underline underline-offset-2">
          {m.link_link_cosmo()}
        </Link>
      </p>
    );
  }
  const address = value.started ? value.profileAddress : sideProfile(value, profiles);
  return (
    <>
      <ProfileRow
        id={`${id}-profile`}
        address={address}
        profiles={profiles}
        select={profiles.length > 1 && !value.started}
        onChange={(profileAddress) => onChange({ profileAddress })}
      />
      {role === "sale" ? (
        <CurrencyRow
          id={`${id}-currency`}
          // a saved code re-seeds a started side's field; a draft's keeps focus as it is typed
          key={value.started ? value.currency : "draft"}
          value={value.currency}
          live={!value.started}
          disabled={pending}
          onChange={(currency) => onChange({ currency })}
        />
      ) : null}
      <SwitchRow
        id={`${id}-hide-serial`}
        label={m.list_create_hide_serial_label()}
        description={m.trade_composer_hide_serial_desc()}
        checked={value.hideSerial}
        disabled={pending}
        onCheckedChange={(hideSerial) => onChange({ hideSerial })}
      />
    </>
  );
}

/** The Cosmo profile: a select with several unstarted, else plain text. */
function ProfileRow({
  id,
  address,
  profiles,
  select,
  onChange,
}: {
  id: string;
  address: string | null;
  profiles: Profiles;
  select: boolean;
  onChange: (address: string) => void;
}) {
  const label = m.list_create_profile_tracked_label();
  if (!select || address === null) {
    return (
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-sm break-words">
          {address ? profileLabel(address, profiles) : m.common_form_none()}
        </span>
      </div>
    );
  }
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={address}
        isItemEqualToValue={(item, next) => item === next || isSameAddress(item, next)}
        onValueChange={(next: string | null) => {
          if (next !== null) onChange(next);
        }}
      >
        <SelectTrigger id={id} className="min-w-0">
          <SelectValue>{(next: string) => profileLabel(next, profiles)}</SelectValue>
        </SelectTrigger>
        <SelectPopup>
          {profiles.map((profile) => (
            <SelectItem key={profile.address} value={profile.address}>
              {displayNickname(profile.address, profile.nickname)}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </div>
  );
}

/**
 * A three-letter code. Unstarted, each keystroke reaches the page's draft, so Add objekts turns on
 * as soon as the code is valid; started, it saves when the field loses focus with a valid new one.
 */
function CurrencyRow({
  id,
  value,
  live,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  live: boolean;
  disabled: boolean;
  onChange: (currency: string) => void;
}) {
  const [text, setText] = useState(value);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{m.list_create_currency_label()}</Label>
      <Input
        id={id}
        aria-required
        aria-describedby={`${id}-hint`}
        maxLength={3}
        placeholder="USD"
        className="min-w-0 uppercase"
        value={live ? value : text}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value.toUpperCase();
          if (live) onChange(next);
          else setText(next);
        }}
        onBlur={() => {
          if (!live && CURRENCY_RE.test(text) && text !== value) onChange(text);
        }}
      />
      <p id={`${id}-hint`} className="text-muted-foreground text-xs text-pretty">
        {m.trade_composer_currency_desc()}
      </p>
    </div>
  );
}
