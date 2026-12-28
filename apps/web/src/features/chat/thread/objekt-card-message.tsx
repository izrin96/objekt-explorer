import type { CardView } from "@repo/api/schemas/chat";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Link } from "@tanstack/react-router";

import { Card } from "@/components/ui/card";
import { getListLinkOption } from "@/features/list/list-link";
import { ListRoleBadge } from "@/features/list/list-role-badge";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { CollectionLabel } from "@/features/objekt/objekt-label";
import { asReprint } from "@/features/objekt/reprint";
import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";

export function ObjektCardMessage({
  card,
  collection,
  onOpen,
}: {
  card: CardView;
  collection: ValidObjekt | undefined;
  onOpen: (objekt: ValidObjekt) => void;
}) {
  const { list } = card;
  const price = card.isQyop
    ? m.objekt_qyop()
    : card.price !== null && list?.currency
      ? formatCurrency(card.price, list.currency)
      : null;

  return (
    <Card className="w-72 max-w-full flex-row gap-3 p-2.5">
      <div className="@container w-20 shrink-0">
        {collection ? (
          <ObjektCard
            objekt={asReprint(collection, card.reprint)!}
            image="thumbnail"
            hideSerial
            hideLabel
            onOpen={onOpen}
          />
        ) : (
          <div className="bg-muted text-muted-foreground rounded-photocard aspect-photocard grid place-items-center p-1 text-center font-mono text-xs leading-snug break-all">
            {card.collectionSlug}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5 text-sm">
        <p className="font-medium break-words">
          <CollectionLabel slug={card.collectionSlug} collection={collection} />
        </p>
        {card.serial !== null ? (
          <p className="text-muted-foreground font-mono text-xs">
            {m.chat_card_serial({ serial: card.serial })}
          </p>
        ) : null}
        {list ? (
          <p className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Link
              {...getListLinkOption(list)}
              className="min-w-0 font-medium break-words underline-offset-2 hover:underline"
            >
              {list.name}
            </Link>
            <ListRoleBadge type={list.listType} />
          </p>
        ) : null}
        {price ? <p className="mt-auto font-semibold">{price}</p> : null}
      </div>
    </Card>
  );
}
