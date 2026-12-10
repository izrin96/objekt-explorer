import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function BuilderGrid({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-8 lg:gap-y-5">
      {children}
    </div>
  );
}

export function BuilderTitle({ children }: { children: ReactNode }) {
  return <div className="min-w-0 lg:col-start-1 lg:row-start-1">{children}</div>;
}

export const STATUS_AREA = "min-w-0 lg:col-start-2 lg:row-start-1 lg:self-end";

export function BuilderBody({
  status,
  sides,
  details,
  hint,
  cancel,
  send,
  picker,
}: {
  status: boolean;
  sides: ReactNode;
  details?: ReactNode;
  hint?: ReactNode;
  cancel: ReactNode;
  send?: ReactNode;
  picker?: ReactNode;
}) {
  return (
    <>
      <div
        className={cn(
          "flex min-w-0 flex-col gap-4 lg:col-start-2",
          status ? "lg:row-start-2" : "lg:row-span-2 lg:row-start-1",
        )}
      >
        {sides}
      </div>
      <div className="contents lg:sticky lg:top-20 lg:col-start-1 lg:row-start-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
        {details}
        <div className="bg-background sticky bottom-0 z-10 -mx-5 -mb-10 flex flex-col gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+--spacing(4))] lg:static lg:m-0 lg:border-0 lg:bg-transparent lg:p-0 max-lg:[html:has(&)]:scroll-pb-28">
          {hint}
          <div className="flex items-center gap-2">
            {cancel}
            {send}
          </div>
        </div>
      </div>
      {picker}
    </>
  );
}
