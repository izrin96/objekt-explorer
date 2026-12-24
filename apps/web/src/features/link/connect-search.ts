import * as z from "zod";

import { isSafeRedirect } from "@/lib/utils";

export const connectSearchSchema = z.object({
  from: z.string().max(2048).refine(isSafeRedirect).optional().catch(undefined),
});
