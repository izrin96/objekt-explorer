import { CompassIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { ReactNode } from "react";

import { ApolloIcon } from "@/components/shared/apollo-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cosmoExplorerCollectionUrl } from "@/lib/cosmo-explorer";
import { formatTimestamp } from "@/lib/time";
import { m } from "@/paraglide/messages";

import { SerialNo } from "../objekt-label";
import { isObjektOwned, memberNames } from "../objekt-utils";

export function ObjektSummary({
  objekt,
  artistName,
  serial,
}: {
  objekt: ValidObjekt;
  artistName: string;
  serial: number | null;
}) {
  const owned = isObjektOwned(objekt);

  const attributes: [label: string, value: ReactNode, mono?: boolean][] = [
    [m.objekt_artist(), artistName],
    [m.objekt_member(), memberNames(objekt)],
    [m.objekt_season(), objekt.season],
    [m.objekt_class(), objekt.class],
    [m.objekt_collection_no(), objekt.collectionNo, true],
    [m.objekt_type(), objekt.onOffline === "offline" ? m.objekt_physical() : m.objekt_digital()],
  ];
  if (owned) {
    attributes.push([
      m.objekt_serial(),
      <SerialNo key="serial" serial={objekt.serial} reprint={objekt.reprint} />,
    ]);
  }

  const apolloUrl = new URL("https://apollo.cafe/");
  apolloUrl.searchParams.set("id", objekt.slug);
  if (serial !== null) apolloUrl.searchParams.set("serial", String(serial));

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4 gap-y-1.5 text-sm">
        {attributes.map(([label, value, mono]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={mono ? "font-mono" : undefined}>{value}</dd>
          </div>
        ))}
        {owned && (
          <>
            <dt className="text-muted-foreground">{m.objekt_transferable()}</dt>
            <dd>
              <Badge variant={objekt.transferable ? "success" : "error"} size="sm">
                {objekt.transferable ? m.objekt_yes() : m.objekt_no()}
              </Badge>
            </dd>
            <dt className="text-muted-foreground">{m.objekt_received()}</dt>
            <dd>{formatTimestamp(new Date(objekt.receivedAt))}</dd>
          </>
        )}
      </dl>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          render={<a href={apolloUrl.href} target="_blank" rel="noreferrer" />}
        >
          <ApolloIcon className="size-4" />
          {m.objekt_view_in_apollo()}
        </Button>
        <Button
          variant="outline"
          size="sm"
          render={
            <a href={cosmoExplorerCollectionUrl(objekt.slug)} target="_blank" rel="noreferrer" />
          }
        >
          <CompassIcon className="size-4" />
          {m.objekt_view_in_cosmo_explorer()}
        </Button>
      </div>
    </div>
  );
}
