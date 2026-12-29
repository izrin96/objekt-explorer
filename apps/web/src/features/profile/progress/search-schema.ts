import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import * as z from "zod";

import { filterSearchSchema } from "@/features/filters/search-schema";

import type { OpenSearch } from "./open-view";

const name = () => z.string().min(1).optional().catch(undefined);

export const progressSearchSchema = filterSearchSchema.extend({ open: name(), cell: name() });

type ProgressSearch = z.infer<typeof progressSearchSchema>;

export function useProgressOpen(): OpenSearch {
  return useSearch({
    from: "/@{$nickname}/progress",
    structuralSharing: true,
    select: ({ open, cell }): OpenSearch => ({ open, cell }),
  });
}

export function useSetProgressOpen(): (next: OpenSearch) => void {
  const navigate = useNavigate();
  return useCallback(
    ({ open, cell }: OpenSearch) => {
      void navigate({
        from: "/@{$nickname}/progress",
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev): ProgressSearch => ({ ...prev, open, cell }),
      });
    },
    [navigate],
  );
}
