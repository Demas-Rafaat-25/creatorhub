import * as Sentry from "@sentry/nextjs";

// Edge runtime (only used by routes that explicitly opt into `runtime = "edge"`)
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
});
