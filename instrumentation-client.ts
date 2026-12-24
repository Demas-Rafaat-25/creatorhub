import * as Sentry from "@sentry/nextjs";

// Browser-side monitoring. Without a DSN the SDK stays disabled, so local development
// and CI never send anything to Sentry.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  replaysSessionSampleRate: 0.1, // 10% of normal sessions
  replaysOnErrorSampleRate: 1.0, // 100% of sessions with errors
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});

// Lets Sentry trace client-side navigations
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
