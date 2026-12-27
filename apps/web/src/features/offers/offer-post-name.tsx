import { namedByLabel, postLabel, type PostTag } from "@repo/api/schemas/trade-post";

import { rich } from "@/components/shared/rich-message";
import { TagBadges } from "@/features/list/tag-label";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

type NamedPost = { name: string; tags?: PostTag[] };

export function OfferPostName({ post, number }: { post: NamedPost; number?: number }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {post.tags?.length ? <TagBadges tags={post.tags} className="flex-nowrap" /> : null}
      {number === undefined || namedByLabel(post.name, number) ? null : (
        <span className="text-muted-foreground shrink-0 font-mono">{postLabel(number)}</span>
      )}
      <span className="truncate">{post.name}</span>
    </span>
  );
}

export function OfferOnPost({ post, className }: { post: NamedPost; className?: string }) {
  return (
    // whitespace-pre: a flex row drops the sentence's own spaces beside the name
    <span className={cn("flex min-w-0 items-center whitespace-pre", className)}>
      {rich(m.offer_on_post, { post: <OfferPostName post={post} /> })}
    </span>
  );
}
