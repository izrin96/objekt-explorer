import { useEffect } from "react";

import type { FacetSurface } from "./facet-keys";

const declared: Partial<Record<FacetSurface, readonly string[]>> = {};

export function useDeclaredFacets(surface: FacetSurface, keys: readonly string[]): void {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    declared[surface] = keys;
    return () => {
      delete declared[surface];
    };
  }, [surface, keys]);
}

export function useFacetParity(): void {
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const inline = declared.inline ?? [];
    const stacked = declared.stacked ?? [];
    const missing = inline.filter((key) => !stacked.includes(key));
    const extra = stacked.filter((key) => !inline.includes(key));
    if (missing.length > 0 || extra.length > 0) {
      console.error(
        `[filters] facet parity broken — mobile is missing [${missing.join(", ")}] and has extra [${extra.join(", ")}]. Render both surfaces from FACETS.`,
      );
    }
  });
}
