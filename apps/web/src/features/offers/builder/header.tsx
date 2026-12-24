import { useEffect, useRef } from "react";

import { m } from "@/paraglide/messages";

import type { OfferRequest } from "./types";

export function BuilderHeader({ request, buying }: { request: OfferRequest; buying: boolean }) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div>
      <h1
        ref={titleRef}
        tabIndex={-1}
        className="font-display text-xl font-semibold tracking-tight text-balance wrap-anywhere outline-none"
      >
        {request.counter
          ? m.offer_builder_counter_title({ name: request.name })
          : buying
            ? m.offer_buy_title({ name: request.name })
            : m.offer_builder_title({ name: request.name })}
      </h1>
      <p className="text-muted-foreground mt-0.5 text-sm text-pretty">
        {m.offer_builder_description()}
      </p>
    </div>
  );
}
