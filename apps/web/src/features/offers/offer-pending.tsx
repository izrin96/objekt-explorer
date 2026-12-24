import { useLocation } from "@tanstack/react-router";

import { PendingStatus } from "@/components/router/pending";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { m } from "@/paraglide/messages";

import { BuilderBody, BuilderGrid, BuilderTitle, STATUS_AREA } from "./builder/layout";

export function OfferPagePending() {
  const matched = useLocation({ select: ({ search }) => "match" in search || "post" in search });
  return (
    <>
      <PendingStatus />
      <Skeleton className="h-8 w-44 max-w-full rounded-lg sm:h-7" />
      <BuilderGrid>
        <BuilderTitle>
          <Skeleton className="my-1 h-5 w-56 max-w-full" />
          <p className="text-muted-foreground mt-0.5 text-sm text-pretty">
            {m.offer_builder_description()}
          </p>
        </BuilderTitle>
        {matched ? (
          <div className={STATUS_AREA}>
            <Skeleton className="my-1 h-3 w-48" />
          </div>
        ) : null}
        <BuilderBody
          status={matched}
          sides={<SidesSkeleton />}
          details={<DetailsSkeleton />}
          cancel={
            <Button variant="outline" disabled>
              {m.common_modal_cancel()}
            </Button>
          }
          send={<SendPending />}
        />
      </BuilderGrid>
    </>
  );
}

export function SidesSkeleton() {
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-2">
      {[0, 1].map((side) => (
        <div key={side} className="@container flex min-w-0 flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-44 rounded-md" />
          <div className="grid grid-cols-4 gap-1 p-0.5 @sm:grid-cols-6">
            {Array.from({ length: 4 }, (_, tile) => (
              <Skeleton key={tile} className="aspect-photocard rounded-photocard" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DetailsSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Skeleton className="h-8 w-28 rounded-lg sm:h-7" />
      <div className="flex min-w-0 flex-col gap-1.5">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-20.5 rounded-lg sm:h-17.5" />
        <Skeleton className="h-4 w-12 self-end" />
      </div>
    </div>
  );
}

export function SendPending({ counter = false }: { counter?: boolean }) {
  return (
    <Button disabled className="flex-1">
      {counter ? m.offer_send_counter() : m.offer_send()}
    </Button>
  );
}
