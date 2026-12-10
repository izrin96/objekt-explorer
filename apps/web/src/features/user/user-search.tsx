import { UserIcon } from "@phosphor-icons/react";
import type { CosmoPublicUser } from "@repo/cosmo/types/user";
import { truncateAddress } from "@repo/lib/address";

import { EmptyState } from "@/components/shared/empty-state";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

function UserAvatar({ image, label }: { image: string | undefined; label: string }) {
  return <PersonAvatar name={label} image={image} className="size-6.5 flex-none" />;
}

export function UserRowBody({ user }: { user: CosmoPublicUser }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <UserAvatar image={user.profileImageUrl} label={user.nickname} />
      <span className="flex-none truncate font-semibold">{user.nickname}</span>
      <span className="text-muted-foreground truncate font-mono text-xs">
        {truncateAddress(user.address)}
      </span>
    </span>
  );
}

const NAME_WIDTHS = ["w-20", "w-14", "w-24", "w-16", "w-28"] as const;

function SearchingRows() {
  return (
    <div role="status" aria-live="polite" className="flex flex-col p-2 text-left">
      <span className="sr-only">{m.nav_search_user_searching()}</span>
      {NAME_WIDTHS.map((width) => (
        <div key={width} aria-hidden className="flex items-center gap-2.5 px-2 py-1.5">
          <Skeleton className="size-6.5 flex-none rounded-full" />
          <Skeleton className={cn("h-3.5", width)} />
          <Skeleton className="h-3 w-24" />
        </div>
      ))}
    </div>
  );
}

export function UserSearchEmpty({
  searching,
  serverError,
  notFound,
}: {
  searching: boolean;
  serverError: string | null;
  notFound: { title: string; hint: string };
}) {
  if (searching) return <SearchingRows />;

  return (
    <EmptyState
      icon={UserIcon}
      title={serverError !== null ? m.nav_search_user_error() : notFound.title}
      hint={serverError ?? notFound.hint}
      bordered={false}
      className="py-8 md:py-8"
    />
  );
}
