import { DEFAULT_STAFF_RANGE, staffDaysSchema } from "@repo/api/schemas/staff-totals";
import * as z from "zod";

export const staffRangeSearchSchema = z.object({
  days: z.coerce.number().pipe(staffDaysSchema).catch(DEFAULT_STAFF_RANGE),
});
