import { StackIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { m } from "@/paraglide/messages";

import { SetName } from "./set-face";

/** For an objekt drawer's `note`: this copy goes only as part of a set. */
export function SetPartNote({
  name,
  label,
  children,
}: {
  name: string;
  label: string;
  children?: ReactNode;
}) {
  return (
    <Alert role="status">
      <StackIcon aria-hidden />
      <AlertDescription className="items-start">
        <p>{m.list_set_part_of()}</p>
        <p className="flex flex-col">
          <span className="text-foreground font-medium text-pretty wrap-anywhere">
            <SetName>{name}</SetName>
          </span>
          <span>{label}</span>
        </p>
        {children}
      </AlertDescription>
    </Alert>
  );
}
