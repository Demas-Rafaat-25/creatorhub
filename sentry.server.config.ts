import * as Sentry from "@sentry/nextjs";

// Node.js runtime (Server Components, route handlers, Server Actions, proxy.ts)
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
});
