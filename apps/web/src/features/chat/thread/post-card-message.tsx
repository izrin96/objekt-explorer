import type { PostCardView } from "@repo/api/schemas/chat";
import { postTitle } from "@repo/api/schemas/trade-post";
import { wantKey } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { MoreCount } from "@/components/shared/more-count";
import { Card } from "@/components/ui/card";
import { formatPostPrices } from "@/features/chat/format";
import { getListLinkOption } from "@/features/list/list-link";
import { LIST_TYPE_LABEL } from "@/features/list/list-type-labels";
import { TagBadges } from "@/features/list/tag-label";
import { OfferThumb } from "@/features/offers/offer-item";
import { formatCount } from "@/lib/number";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

type Collections = Readonly<Record<string, ValidObjekt | undefined>>;
type PostSide = NonNullable<NonNullable<PostCardView["post"]>["has"]>;
type MatchSide = NonNullable<PostCardView["match"]>["ownerHas"];

export function PostCardMessage({
  view,
  mine,
  collections,
  onOpen,
  action,
}: {
  view: PostCardView;
  mine: boolean;
  collections: Collections;
  onOpen: (objekt: ValidObjekt) => void;
  action?: ReactNode;
}) {
  const { post, match } = view;
  const price = !match && post && !post.wants ? post.price : null;
  const sets = post?.sets ?? 0;
  const title =
    post && post.number !== null ? postTitle({ name: post.name, number: post.number }) : null;

  return (
    <Card className="w-72 max-w-full gap-2 p-2.5 text-sm">
      {action ? <div className="absolute end-1 top-1">{action}</div> : null}
      {post ? (
        <div className={cn("flex min-w-0 flex-col gap-0.5", action && "pe-7")}>
          <p className="flex min-w-0 items-center gap-2">
            <TagBadges tags={post.tags} />
            <span className="min-w-0 truncate font-medium">
              {m.chat_post_title({ name: post.owner.name })}
            </span>
            {title?.label == null ? null : (
              <span className="text-muted-foreground shrink-0 font-mono">{title.label}</span>
            )}
          </p>
          {title?.name == null ? null : <p className="min-w-0 truncate">{title.name}</p>}
        </div>
      ) : (
        <p className={cn("text-muted-foreground", action && "pe-7")}>{m.chat_post_removed()}</p>
      )}

      {match ? (
        <>
          <MatchRow
            side={match.ownerHas}
            label={mine ? m.trade_match_they_have : m.trade_match_you_have}
            collections={collections}
            onOpen={onOpen}
          />
          <MatchRow
            side={match.senderHas}
            label={mine ? m.trade_match_you_have : m.trade_match_they_have}
            collections={collections}
            onOpen={onOpen}
          />
        </>
      ) : post ? (
        <>
          {post.has ? (
            <Strip
              role={post.tag === "wts" ? "sale" : "have"}
              side={post.has}
              collections={collections}
              onOpen={onOpen}
            />
          ) : null}
          {post.wants ? (
            <Strip role="want" side={post.wants} collections={collections} onOpen={onOpen} />
          ) : null}
        </>
      ) : null}

      {price || sets > 0 ? <PostTerms price={price} sets={sets} /> : null}

      {post ? (
        <Link
          {...(mine && post.owner.handle
            ? {
                to: "/trade/@{$handle}/$slug",
                params: { handle: post.owner.handle, slug: post.list.slug },
              }
            : getListLinkOption(post.list))}
          preload={false}
          className="self-start text-xs font-medium underline underline-offset-2 hover:no-underline"
        >
          {m.chat_post_open()}
        </Link>
      ) : null}
    </Card>
  );
}

function Thumbs({
  slugs,
  versions,
  collections,
  onOpen,
  className,
}: {
  slugs: readonly string[];
  versions?: PostSide["versions"];
  collections: Collections;
  onOpen: (objekt: ValidObjekt) => void;
  className: string;
}) {
  return slugs.map((slug, index) => (
    <li key={wantKey(slug, versions?.[index])} className={className}>
      <OfferThumb
        slug={slug}
        collection={collections[slug]}
        version={versions?.[index]}
        onOpen={onOpen}
        className="w-full"
      />
    </li>
  ));
}

function Strip({
  role,
  side: { slugs, versions, more, copyCount },
  collections,
  onOpen,
}: {
  role: "have" | "want" | "sale";
  side: PostSide;
  collections: Collections;
  onOpen: (objekt: ValidObjekt) => void;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-1">
      <h3 className={cn("text-xs", TONE_INK[role])}>
        {LIST_TYPE_LABEL[role]()} {copyCount ?? slugs.length + more}
      </h3>
      {slugs.length === 0 ? (
        <p className="text-muted-foreground text-xs">{m.trade_strip_none()}</p>
      ) : (
        <ul className="flex min-w-0 items-center gap-1 overflow-hidden">
          <Thumbs
            slugs={slugs}
            versions={versions}
            collections={collections}
            onOpen={onOpen}
            className="w-8 shrink-0"
          />
          {more > 0 ? (
            <li className="text-muted-foreground ps-1 text-xs">
              <MoreCount count={more} />
            </li>
          ) : null}
        </ul>
      )}
    </section>
  );
}

function MatchRow({
  side: { count, slugs },
  label,
  collections,
  onOpen,
}: {
  side: MatchSide;
  label: (inputs: { count: number }) => ReactNode;
  collections: Collections;
  onOpen: (objekt: ValidObjekt) => void;
}) {
  if (count === 0) return null;
  return (
    <section className="flex min-w-0 flex-col gap-1.5">
      <h3 className="text-sm">{label({ count })}</h3>
      <ul className="flex min-w-0 items-center gap-1.5">
        <Thumbs slugs={slugs} collections={collections} onOpen={onOpen} className="w-10 shrink-0" />
      </ul>
    </section>
  );
}

function PostTerms({
  price,
  sets,
}: {
  price: NonNullable<PostCardView["post"]>["price"];
  sets: number;
}) {
  const range = price && formatPostPrices(price.min, price.max, price.currency);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      {price && range ? (
        <span className="font-semibold">
          {price.min === price.max ? range.min : m.chat_post_price(range)}
        </span>
      ) : null}
      {sets > 0 ? (
        <span className="text-muted-foreground">
          {sets === 1
            ? m.chat_post_card_set_one()
            : m.chat_post_card_sets({ count: formatCount(sets) })}
        </span>
      ) : null}
    </p>
  );
}
