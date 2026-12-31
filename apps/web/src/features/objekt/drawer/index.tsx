import type { ObjektVersion } from "@repo/lib/reprint";
import type { OwnedGridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, Suspense, lazy, useEffect, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { Drawer, DrawerPopup } from "@/components/ui/drawer";
import { Skeleton } from "@/components/ui/skeleton";
import { preloadWhenIdle } from "@/lib/preload";

import type { DrawerTab } from "./body";
import type { OwnedRowMenu } from "./owned";

const loadBody = () => import("./body");
const DrawerBody = lazy(() => loadBody().then((mod) => ({ default: mod.DrawerBody })));

type Props = {
  objekt: ValidObjekt | null;
  onClose: () => void;
  defaultTab?: Extract<DrawerTab, "serials" | "market">;
  owned?: OwnedGridObjekt[];
  ownedMenu?: OwnedRowMenu;
  selectable?: boolean;
  tickIds?: readonly string[];
  menu?: ReactNode;
  serial?: number;
  onSerialChange?: (serial: number | undefined) => void;
  marketVersion?: ObjektVersion;
  note?: ReactNode;
  finalFocus?: () => HTMLElement | boolean | null;
};

export function ObjektDrawer({
  objekt,
  onClose,
  defaultTab = "serials",
  owned,
  ownedMenu,
  selectable = false,
  tickIds,
  menu,
  serial,
  onSerialChange,
  marketVersion,
  note,
  finalFocus,
}: Props) {
  const showOwned = owned !== undefined;
  useEffect(() => preloadWhenIdle(loadBody), []);
  const [tab, setTab] = useState<DrawerTab>(showOwned ? "owned" : defaultTab);

  const openId = objekt?.id ?? null;
  const [seenId, setSeenId] = useState<string | null>(null);
  if (openId !== seenId) {
    setSeenId(openId);
    if (openId !== null && serial !== undefined) setTab("serials");
  }

  return (
    <Drawer
      position="right"
      open={objekt !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerPopup showCloseButton className="sm:max-w-xl" finalFocus={finalFocus}>
        {objekt && (
          <Suspense fallback={<BodyFallback />}>
            <DrawerBody
              key={objekt.id}
              objekt={objekt}
              initialSerial={serial}
              onSerialChange={onSerialChange}
              marketVersion={marketVersion}
              tab={tab}
              onTabChange={setTab}
              owned={owned}
              ownedMenu={ownedMenu}
              selectable={selectable}
              tickIds={tickIds}
              menu={menu}
              note={note}
            />
          </Suspense>
        )}
      </DrawerPopup>
    </Drawer>
  );
}

function BodyFallback() {
  return (
    <div className="flex flex-col gap-4 p-6">
      <PendingStatus />
      <Skeleton className="aspect-[5.5/8.5] w-full rounded-xl" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
