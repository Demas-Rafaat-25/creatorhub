"use client";

import { useState } from "react";
import { triggerServerError } from "@/app/actions/sentry-test-actions";
import { Button } from "@/components/ui/button";

export function SentryTestPanel() {
  const [crashed, setCrashed] = useState(false);
  const [serverMessage, setServerMessage] = useState<string | null>(null);

  // Throwing while rendering is caught by the root error boundary (global-error.tsx)
  if (crashed) {
    throw new Error("Sentry test: intentional render error");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Button
          variant="destructive"
          onClick={() => {
            // Uncaught error in an event handler: Sentry records it together with a Session Replay
            throw new Error("Sentry test: uncaught client error");
          }}
        >
          Throw uncaught client error
        </Button>

        <Button variant="outline" onClick={() => setCrashed(true)}>
          Crash the page (render error)
        </Button>

        <Button
          variant="outline"
          onClick={async () => {
            try {
              await triggerServerError();
              setServerMessage("No error was thrown (admin only).");
            } catch {
              setServerMessage("The server action threw. Check Sentry for the event.");
            }
          }}
        >
          Throw server error
        </Button>
      </div>

      {serverMessage && (
        <p className="text-sm text-muted-foreground" role="status">
          {serverMessage}
        </p>
      )}
    </div>
  );
}
