import * as z from "zod";

import { isSafeRedirect } from "@/lib/utils";

/** The link steps' search: `from` is the page to offer the way back to. */
export const connectSearchSchema = z.object({
  from: z.string().max(2048).refine(isSafeRedirect).optional().catch(undefined),
});
