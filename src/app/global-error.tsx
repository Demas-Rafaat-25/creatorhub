"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
// global-error replaces the root layout, so the stylesheet has to be imported here too
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
        <h2 className="text-2xl font-bold">Something went wrong!</h2>
        <p className="text-sm text-slate-500">
          The error was reported to our team.
          {error.digest ? ` Reference: ${error.digest}` : ""}
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-4 rounded-md bg-brand-500 px-4 py-2 text-brand-foreground hover:bg-brand-600"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
