import { CANCELLED_TOPUP_REPORT_DAYS, REPORT_AFTER_DAYS } from "@repo/api/schemas/offer";

import { errorReason } from "@/lib/orpc-error";
import { relativeTime } from "@/lib/time";
import { m } from "@/paraglide/messages";

export function reportRefusal(error: unknown) {
  const { reason, retryAt } = errorReason(error);
  if (reason === "not_reportable") {
    return m.mod_report_not_reportable({
      days: REPORT_AFTER_DAYS,
      window: CANCELLED_TOPUP_REPORT_DAYS,
    });
  }
  if (reason === "daily_limit") return m.mod_error_daily_limit();
  if (reason !== "report_limit") return null;
  const at = retryAt ? new Date(retryAt).getTime() : Date.now();
  return m.mod_report_limit({ time: relativeTime(at, Date.now(), "hour") });
}
