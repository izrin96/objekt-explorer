import { postTitle } from "@repo/api/schemas/trade-post";

import { cn } from "@/lib/utils";

/** A post's name, when it has one, then its label, muted: the one way a post's title is drawn. */
export function PostTitle({
  name,
  number,
  className,
}: {
  name: string | null;
  number: number;
  className?: string;
}) {
  const title = postTitle({ name, number });
  return (
    <>
      {title.name === null ? null : (
        <span
          className={cn("text-foreground min-w-0 font-medium break-words normal-case", className)}
        >
          {title.name}
        </span>
      )}
      {title.label === null ? null : (
        <span className={cn("text-muted-foreground font-mono normal-case", className)}>
          {title.label}
        </span>
      )}
    </>
  );
}
