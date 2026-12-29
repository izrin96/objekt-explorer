import type { ListObjekt } from "@repo/lib/types/objekt";
import { useCallback, useState } from "react";

import type { SetDialogMode } from "./set-dialog";
import { looseOf, type SetGroup } from "./set-entries";

export function useEntryDialogs() {
  const [priceTarget, setPriceTarget] = useState<ListObjekt[]>([]);
  const [ratioTarget, setRatioTarget] = useState<ListObjekt[]>([]);
  const [countTarget, setCountTarget] = useState<ListObjekt[]>([]);
  const [versionTarget, setVersionTarget] = useState<ListObjekt[]>([]);
  const [removeTarget, setRemoveTarget] = useState<ListObjekt[]>([]);
  const [priceOpen, setPriceOpen] = useState(false);
  const [ratioOpen, setRatioOpen] = useState(false);
  const [countOpen, setCountOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [setTarget, setSetTarget] = useState<{ mode: SetDialogMode; objekts: ListObjekt[] }>({
    mode: "make",
    objekts: [],
  });
  const [setOpen, setSetOpen] = useState(false);
  const [ungroupTarget, setUngroupTarget] = useState<SetGroup<ListObjekt>[]>([]);
  const [ungroupOpen, setUngroupOpen] = useState(false);

  const openPrice = useCallback((objekts: ListObjekt[]) => {
    setPriceTarget(looseOf(objekts));
    setPriceOpen(true);
  }, []);

  const openRatio = useCallback((objekts: ListObjekt[]) => {
    setRatioTarget(looseOf(objekts));
    setRatioOpen(true);
  }, []);

  const openCount = useCallback((objekts: ListObjekt[]) => {
    setCountTarget(objekts);
    setCountOpen(true);
  }, []);

  const openVersion = useCallback((objekts: ListObjekt[]) => {
    setVersionTarget(objekts);
    setVersionOpen(true);
  }, []);

  const openRemove = useCallback((objekts: ListObjekt[]) => {
    setRemoveTarget(objekts);
    setRemoveOpen(true);
  }, []);

  const openSet = useCallback((mode: SetDialogMode, objekts: ListObjekt[]) => {
    setSetTarget({ mode, objekts });
    setSetOpen(true);
  }, []);

  const openUngroup = useCallback((sets: SetGroup<ListObjekt>[]) => {
    setUngroupTarget(sets);
    setUngroupOpen(true);
  }, []);

  return {
    openUngroup,
    ungroup: { open: ungroupOpen, onOpenChange: setUngroupOpen, sets: ungroupTarget },
    openSet,
    set: { open: setOpen, onOpenChange: setSetOpen, ...setTarget },
    openPrice,
    openRatio,
    openCount,
    openRemove,
    openVersion,
    version: { open: versionOpen, onOpenChange: setVersionOpen, objekts: versionTarget },
    price: { open: priceOpen, onOpenChange: setPriceOpen, objekts: priceTarget },
    ratio: { open: ratioOpen, onOpenChange: setRatioOpen, objekts: ratioTarget },
    count: { open: countOpen, onOpenChange: setCountOpen, objekts: countTarget },
    remove: { open: removeOpen, onOpenChange: setRemoveOpen, objekts: removeTarget },
  };
}
