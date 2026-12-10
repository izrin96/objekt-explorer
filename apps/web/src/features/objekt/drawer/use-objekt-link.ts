import type { GridObjekt } from "@repo/lib/types/objekt";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useState } from "react";

import { type ObjektSearch, tokenIdOf } from "./search-schema";

function matchesLink(objekt: GridObjekt, { slug, id }: ObjektSearch) {
  return id !== undefined ? tokenIdOf(objekt) === id : objekt.slug === slug;
}

function resolveLink<T extends GridObjekt>(
  sources: readonly (readonly T[])[],
  link: ObjektSearch,
): T | null {
  for (const source of sources) {
    for (const objekt of source) {
      if (matchesLink(objekt, link)) return objekt;
    }
  }
  return null;
}

export function useObjektLink<T extends GridObjekt>(
  sources: readonly (readonly T[])[],
  ready: boolean,
) {
  const navigate = useNavigate();
  const { slug, id, serial } = useSearch({
    strict: false,
    structuralSharing: true,
    select: (search) => ({ slug: search.slug, id: search.id, serial: search.serial }),
  });
  const [picked, setPicked] = useState<T | null>(null);
  const linked = slug !== undefined || id !== undefined;
  const active = !linked
    ? null
    : ready
      ? resolveLink(sources, { slug, id })
      : picked !== null && matchesLink(picked, { slug, id })
        ? picked
        : null;

  const open = useCallback(
    (objekt: T) => {
      setPicked(objekt);
      const token = tokenIdOf(objekt);
      void navigate({
        to: ".",
        replace: true,
        search: (prev: ObjektSearch): ObjektSearch => ({
          ...prev,
          slug: token === undefined ? objekt.slug : undefined,
          id: token,
          serial: undefined,
        }),
        resetScroll: false,
      });
    },
    [navigate],
  );

  const close = useCallback(() => {
    setPicked(null);
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: ({ slug: _slug, id: _id, serial: _serial, ...rest }: ObjektSearch): ObjektSearch =>
        rest,
    });
  }, [navigate]);

  const changeSerial = useCallback(
    (value: number | undefined) => {
      if (value !== undefined && value < 1) return;
      void navigate({
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev: ObjektSearch): ObjektSearch => ({ ...prev, serial: value }),
      });
    },
    [navigate],
  );

  return { active, serial: active === null ? undefined : serial, open, close, changeSerial };
}
