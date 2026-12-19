import { logger } from "./logger";

/** Optional error monitoring — set SENTRY_DSN to enable. */
export function initMonitoring(): void {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;

  logger.info("SENTRY_DSN is set; configure @sentry/node in production when ready.");
}

export function captureException(err: unknown, context?: Record<string, unknown>): void {
  const dsn = process.env.SENTRY_DSN?.trim();
  if (!dsn) return;
  logger.error({ err, ...context }, "Captured exception (Sentry DSN configured)");
}
