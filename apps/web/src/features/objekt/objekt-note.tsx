import { NoteIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export function ObjektNote({ note }: { note: string }) {
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        render={<Button variant="ghost" size="icon-xs" aria-label={m.objekt_note_aria()} />}
      >
        <NoteIcon />
      </PopoverTrigger>
      <PopoverPopup padding="sm" className="max-w-64 text-sm wrap-anywhere">
        <span className="flex flex-col gap-2">
          {note.split("\n").map((line, i) => (
            <span key={i}>
              {i === 0 ? <span className="text-muted-foreground">{m.objekt_note()}: </span> : null}
              {line}
            </span>
          ))}
        </span>
      </PopoverPopup>
    </Popover>
  );
}

export function ObjektNoteText({ note, className }: { note: string; className?: string }) {
  return (
    <Popover>
      <PopoverTrigger openOnHover className={cn("min-w-0 truncate", className)}>
        {note}
      </PopoverTrigger>
      <PopoverPopup
        padding="sm"
        aria-label={m.objekt_note()}
        className="max-w-64 text-sm wrap-anywhere whitespace-pre-line"
      >
        {note}
      </PopoverPopup>
    </Popover>
  );
}
