import { CheckIcon, CompassIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import type { PublicProfile } from "@repo/api/schemas/profile";
import { truncateAddress } from "@repo/lib/address";

import { ApolloIcon } from "@/components/shared/apollo-icon";
import { CopyButton } from "@/components/shared/copy-button";
import { SocialBadge } from "@/components/shared/social-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/ui/tooltip";
import { MessageButton } from "@/features/chat/message-button";
import { EditCosmoDialog } from "@/features/link/edit-cosmo-dialog";
import { SafetyMenu } from "@/features/moderation/safety-menu";
import { TrustLine } from "@/features/offers/trust-line";
import { OnlineAvatar } from "@/features/presence/online-avatar";
import { displayNickname } from "@/lib/address";
import { cosmoExplorerProfileUrl } from "@/lib/cosmo-explorer";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { ProfileBanner } from "./profile-banner";
import { useProfileAuthed } from "./use-profile";

export function ProfileHeader({ profile }: { profile: PublicProfile }) {
  const isProfileAuthed = useProfileAuthed();
  const nickname = displayNickname(profile.address, profile.nickname);
  const hasBanner = Boolean(profile.bannerImgUrl && profile.bannerImgType);
  const bannerHidden = useSettings((s) => s.hideBanner);
  const set = useSettings((s) => s.set);
  const bannerToggleLabel = bannerHidden ? m.profile_banner_show() : m.profile_banner_hide();

  return (
    <div className="relative">
      <ProfileBanner profile={profile} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        {/* both grow: sized to their content, Safari measures the trust line a few pixels
            shorter than it draws it and wraps its last word */}
        <div className="flex min-w-0 grow items-end gap-3.5">
          <OnlineAvatar
            userId={isProfileAuthed ? undefined : profile.userId}
            name={nickname}
            image={profile.user?.image}
            className="border-background size-16 border-3 text-base font-semibold"
          />
          <div className="min-w-0 grow">
            <div className="flex items-center gap-2">
              <h1 className="font-display truncate text-xl font-semibold tracking-tight">
                {nickname}
              </h1>
              {profile.verified === true && (
                <Badge variant="outline" size="sm" className="font-semibold tracking-wide">
                  <CheckIcon weight="bold" aria-hidden />
                  {m.profile_header_verified()}
                </Badge>
              )}
            </div>
            <div className="text-muted-foreground flex items-center gap-1.5 font-mono text-xs">
              <Tooltip>
                <TooltipTrigger render={<span className="max-w-[26ch] truncate" />}>
                  {truncateAddress(profile.address)}
                </TooltipTrigger>
                <TooltipPopup className="font-mono">{profile.address}</TooltipPopup>
              </Tooltip>
              <CopyButton
                text={profile.address}
                label={m.common_copy_button()}
                toastTitle={m.profile_header_address_copied()}
              />
            </div>
            <TrustLine reputation={profile.reputation} className="mt-1" />
            {profile.user && (
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {profile.user.name && <SocialBadge platform="cosmo" username={profile.user.name} />}
                {profile.user.discord && (
                  <SocialBadge platform="discord" username={profile.user.discord} />
                )}
                {profile.user.twitter && (
                  <SocialBadge platform="twitter" username={profile.user.twitter} />
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 max-md:w-full">
          {hasBanner && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={bannerToggleLabel}
                    onClick={() => set({ hideBanner: !bannerHidden })}
                  />
                }
              >
                {bannerHidden ? <EyeIcon /> : <EyeSlashIcon />}
              </TooltipTrigger>
              <TooltipPopup>{bannerToggleLabel}</TooltipPopup>
            </Tooltip>
          )}

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={m.profile_header_view_in_apollo()}
                  render={
                    <a
                      href={`https://apollo.cafe/@${profile.nickname ?? profile.address}`}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                />
              }
            >
              <ApolloIcon className="size-4" />
            </TooltipTrigger>
            <TooltipPopup>{m.profile_header_view_in_apollo()}</TooltipPopup>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={m.profile_header_view_in_cosmo_explorer()}
                  render={
                    <a
                      href={cosmoExplorerProfileUrl(profile.nickname, profile.address)}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                />
              }
            >
              <CompassIcon className="size-4" />
            </TooltipTrigger>
            <TooltipPopup>{m.profile_header_view_in_cosmo_explorer()}</TooltipPopup>
          </Tooltip>

          {profile.messageable === true && !isProfileAuthed && (
            <MessageButton target={{ kind: "profile", address: profile.address }} />
          )}

          {profile.userId !== undefined && !isProfileAuthed && (
            <SafetyMenu
              userId={profile.userId}
              name={nickname}
              report
              blockedByMe={profile.blockedByMe === true}
            />
          )}

          {isProfileAuthed && (
            <EditCosmoDialog address={profile.address}>
              <Button size="sm">{m.profile_header_edit_profile()}</Button>
            </EditCosmoDialog>
          )}
        </div>
      </div>

      {profile.bio ? (
        <p className="mt-3 max-w-prose text-sm text-pretty break-words whitespace-pre-wrap">
          {profile.bio}
        </p>
      ) : null}
    </div>
  );
}
