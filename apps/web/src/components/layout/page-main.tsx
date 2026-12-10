import { createContext, use, type ReactNode } from "react";

import { cn, containerClass } from "@/lib/utils";

const InPageMain = createContext(false);

export function PageMain({ className, children }: { className?: string; children: ReactNode }) {
  const nested = use(InPageMain);
  if (nested) return <>{children}</>;

  return (
    <InPageMain value={true}>
      <main
        data-overflow-guard
        className={cn(containerClass, "flex flex-1 flex-col gap-4.5 px-5 pt-5 pb-10", className)}
      >
        {children}
      </main>
    </InPageMain>
  );
}
