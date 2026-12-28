import type { ValidObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

import { getCollectionShortNo } from "./objekt-utils";
import { ReprintChip } from "./reprint-chip";

export function SerialNo({
  serial,
  estimated,
  reprint,
}: {
  serial: number;
  estimated?: boolean;
  reprint?: boolean;
}) {
  return (
    <span className="font-mono whitespace-nowrap">
      {estimated ? (
        <>
          <span aria-hidden="true">~</span>
          <span className="sr-only">{m.offer_serial_estimated()} </span>
        </>
      ) : null}
      #{serial}
      {reprint ? <ReprintChip className="ms-1 align-middle" /> : null}
    </span>
  );
}

export function CollectionLabel({
  slug,
  collection,
  serial,
  estimated,
  reprint,
}: {
  slug: string;
  collection: ValidObjekt | undefined;
  serial?: number | null;
  estimated?: boolean;
  reprint?: boolean;
}) {
  return (
    <>
      {collection ? (
        <>
          {collection.member}{" "}
          <span className="whitespace-nowrap">{getCollectionShortNo(collection)}</span>
        </>
      ) : (
        <span className="font-mono break-all">{slug}</span>
      )}
      {serial !== undefined && serial !== null ? (
        <>
          {" "}
          <SerialNo serial={serial} estimated={estimated} />
        </>
      ) : null}
      {reprint ? <ReprintChip className="ms-1 align-middle" /> : null}
    </>
  );
}
