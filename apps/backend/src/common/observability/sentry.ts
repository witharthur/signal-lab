import * as Sentry from '@sentry/node';

let sentryInitialized = false;

export function initializeSentry(): void {
  if (sentryInitialized) {
    return;
  }

  const dsn = process.env.SENTRY_DSN;

  if (!dsn) {
    return;
  }

  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT ?? 'local',
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? 1),
  });

  sentryInitialized = true;
}

export function addScenarioBreadcrumb(
  message: string,
  data?: Record<string, unknown>,
): void {
  if (!sentryInitialized) {
    return;
  }

  Sentry.addBreadcrumb({
    category: 'scenario',
    level: 'warning',
    message,
    data,
  });
}

export function captureScenarioException(
  exception: Error,
  extra?: Record<string, unknown>,
): void {
  if (!sentryInitialized) {
    return;
  }

  Sentry.captureException(exception, {
    extra,
  });
}
