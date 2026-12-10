import { truncateAddress } from "@repo/lib/address";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef } from "react";

import { CursorCard } from "@/components/shared/cursor-card";
import { cursorCardDelays } from "@/components/shared/cursor-card-delays";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipPrimitive } from "@/components/ui/tooltip";
import { displayNickname, nicknameParam } from "@/lib/address";
import { formatCount } from "@/lib/number";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { BannerThumb } from "./banner-thumb";

type Payload = { address: string; nickname: string | null | undefined };

const profileCardHandle = TooltipPrimitive.createHandle<Payload>();

function profileParams(address: string, nickname: string | null | undefined) {
  return { nickname: nicknameParam(address, nickname) };
}

export function ProfileLink({
  address,
  nickname,
  className,
  children,
}: {
  address: string;
  nickname: string | null | undefined;
  className?: string;
  children: ReactNode;
}) {
  return (
    <TooltipPrimitive.Trigger
      handle={profileCardHandle}
      payload={{ address, nickname }}
      {...cursorCardDelays}
      render={
        <Link to="/@{$nickname}" params={profileParams(address, nickname)} className={className} />
      }
    >
      {children}
    </TooltipPrimitive.Trigger>
  );
}

export function ProfileCell({
  address,
  nickname,
  className,
  linkClassName,
  title,
  before,
  after,
  children,
}: {
  address: string;
  nickname: string | null | undefined;
  className?: string;
  linkClassName?: string;
  title?: string;
  before?: ReactNode;
  after?: ReactNode;
  children: ReactNode;
}) {
  return (
    <TooltipPrimitive.Trigger
      handle={profileCardHandle}
      payload={{ address, nickname }}
      {...cursorCardDelays}
      render={<span className={className} />}
    >
      {before}
      <Link
        to="/@{$nickname}"
        params={profileParams(address, nickname)}
        title={title}
        className={linkClassName}
      >
        {children}
      </Link>
      {after}
    </TooltipPrimitive.Trigger>
  );
}

export function ProfileHoverCard() {
  return (
    <CursorCard handle={profileCardHandle} className="w-72">
      {(payload) => <CardBody key={payload.address} {...payload} />}
    </CursorCard>
  );
}

function CardBody({ address, nickname }: Payload) {
  const { data } = useQuery(
    orpc.profile.preview.queryOptions({
      input: { address: address.toLowerCase() },
      staleTime: 60_000,
    }),
  );
  const bannerHidden = useSettings((s) => s.hideBanner);
  const videoRef = useRef<HTMLVideoElement>(null);
  const bannerUrl = data?.bannerImgUrl;

  useEffect(() => {
    if (!bannerUrl || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void videoRef.current?.play().catch(() => undefined);
  }, [bannerUrl]);

  const name = displayNickname(address, data ? data.nickname : nickname);
  const named = name !== truncateAddress(address);

  return (
    <>
      {!bannerHidden && data?.bannerImgUrl && (
        <BannerThumb
          bannerImgUrl={data.bannerImgUrl}
          bannerImgType={data.bannerImgType}
          videoRef={videoRef}
        />
      )}

      <div className="flex items-center gap-3 p-3">
        <PersonAvatar
          name={name}
          image={data?.user?.image}
          className="size-10 shrink-0 text-sm font-semibold"
        />

        <div className="flex min-w-0 flex-col gap-0.5">
          <span
            className={cn("truncate", named ? "font-display font-semibold" : "font-mono text-sm")}
          >
            {name}
          </span>

          {data === undefined ? (
            <Skeleton className="h-4 w-32" />
          ) : (
            data.counts && (
              <span className="text-muted-foreground truncate text-xs">
                <span className="text-foreground font-semibold">
                  {formatCount(data.counts.objekts)}
                </span>{" "}
                {m.profile_stats_owned()} ·{" "}
                <span className="text-foreground font-semibold">
                  {formatCount(data.counts.collections)}
                </span>{" "}
                {m.profile_stats_collections()}
              </span>
            )
          )}
        </div>
      </div>
    </>
  );
}
