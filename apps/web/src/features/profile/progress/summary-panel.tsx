import type { ReactNode } from "react";

export function SummaryGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">{children}</div>;
}

export function SummaryPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-card rounded-lg border px-4 py-3.5">
      <h2 className="font-display text-foreground/80 mb-2.5 text-sm font-semibold">{title}</h2>
      {children}
    </section>
  );
}
