import { activityTypeSchema, type ActivityType } from "@repo/api/schemas/activity";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import type * as z from "zod";

import { defaultFilters, filterSearchSchema } from "@/features/filters/search-schema";

import { spinsSearchSchema } from "./spins-search";

const { at: _at, ...resetPatch } = defaultFilters;

export const activitySearchSchema = filterSearchSchema.extend({
  type: activityTypeSchema.optional().catch(undefined),
  spins: spinsSearchSchema,
});

type ActivitySearch = z.infer<typeof activitySearchSchema>;

export function useActivityType(): ActivityType {
  return useSearch({
    from: "/(container)/activity",
    select: (search) => search.type ?? "all",
  });
}

export function useSetActivityType(): (type: ActivityType) => void {
  const navigate = useNavigate();
  return useCallback(
    (type: ActivityType) => {
      void navigate({
        from: "/activity",
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev): ActivitySearch => ({
          ...prev,
          type: type === "all" ? undefined : type,
        }),
      });
    },
    [navigate],
  );
}

export function useResetActivity(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    void navigate({
      from: "/activity",
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev): ActivitySearch => ({ ...resetPatch, spins: prev.spins }),
    });
  }, [navigate]);
}
