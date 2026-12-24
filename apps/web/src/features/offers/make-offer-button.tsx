import { HandshakeIcon } from "@phosphor-icons/react";
import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import { useStartGate } from "@/features/user/start-gate";
import { m } from "@/paraglide/messages";

import { offerLink, type OfferStart } from "./offer-link";
import { rememberOpener, takeReturn } from "./return-focus";

type MakeOfferProps = {
  start: Omit<OfferStart, "from">;
  label?: string;
  variant?: ButtonProps["variant"];
  className?: string;
};

export function MakeOfferButton({
  start,
  label = m.offer_make(),
  variant = "outline",
  className,
}: MakeOfferProps) {
  const { gate } = useStartGate("offer");
  const from = useLocation({ select: (location) => location.href });
  const ref = useRef<HTMLAnchorElement>(null);
  const opener = `offer:${JSON.stringify(start)}`;
  useEffect(() => {
    if (takeReturn(opener)) ref.current?.focus({ preventScroll: true });
  }, [opener]);

  return (
    <Button
      variant={variant}
      size="sm"
      className={className}
      render={
        <Link
          ref={ref}
          {...offerLink({ ...start, from })}
          preload={false}
          onClick={(event) => {
            if (!gate()) event.preventDefault();
            else rememberOpener(opener);
          }}
        />
      }
    >
      <HandshakeIcon />
      <span>{label}</span>
    </Button>
  );
}
