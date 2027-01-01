import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import * as z from "zod";

import { filterSearchSchema } from "@/features/filters/search-schema";

// no other filter on a pasted address may reach a count. Each is set to undefined, not left out:
// the router keeps a key this schema says nothing about, unparsed, and the filter bar then reads it
export const gridsSearchSchema = filterSearchSchema
  .extend({ open: z.string().min(1).optional().catch(undefined) })
  .transform(({ member, season, edition, open, ...others }) => ({
    ...(Object.fromEntries(Object.keys(others).map((key) => [key, undefined])) as object),
    member,
    season,
    edition,
    open,
  }));

type GridsSearch = z.infer<typeof gridsSearchSchema>;

export function useOpenGrid() {
  const open = useSearch({ from: "/@{$nickname}/grids", select: (search) => search.open });
  const navigate = useNavigate();
  const setOpen = useCallback(
    (next: string | undefined) => {
      void navigate({
        from: "/@{$nickname}/grids",
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev): GridsSearch => ({ ...prev, open: next }),
      });
    },
    [navigate],
  );
  return [open, setOpen] as const;
}
