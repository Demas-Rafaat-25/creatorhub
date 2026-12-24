"use server";

import { auth } from "@/auth";

// Used by /admin/sentry-test to prove that server-side errors reach Sentry.
export async function triggerServerError(): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return; // never let anonymous users spam the error log

  throw new Error("Sentry test: intentional server error");
}
