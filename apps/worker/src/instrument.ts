import {
  DATA_COLLECTION,
  isExpectedError,
  scrubBreadcrumb,
  scrubEvent,
} from "@repo/lib/error-scrub";
import * as Sentry from "@sentry/bun";

import { errorReport, setErrorSink } from "./lib/log";

const dsn = process.env.WORKER_SENTRY_DSN || undefined;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || undefined,
    release: process.env.SENTRY_RELEASE || undefined,
    dataCollection: DATA_COLLECTION,
    integrations: [
      // Bun exits on an unhandled rejection; the SDK's default would only log it
      Sentry.onUnhandledRejectionIntegration({ mode: "strict" }),
    ],
    beforeSend: (event, hint) =>
      isExpectedError(hint.originalException) ? null : scrubEvent(event),
    beforeBreadcrumb: (breadcrumb) => scrubBreadcrumb(breadcrumb),
  });

  setErrorSink((tag, args) => {
    const { error, message } = errorReport(args);
    Sentry.withScope((scope) => {
      scope.setTag("job", tag);
      if (error) {
        scope.setExtra("log", message);
        Sentry.captureException(error);
      } else {
        Sentry.captureMessage(`[${tag}] ${message}`, "error");
      }
    });
  });
}

export async function flushErrorTracking() {
  if (dsn) await Sentry.flush(2000);
}
