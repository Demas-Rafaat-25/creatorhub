import { SentryTestPanel } from "@/components/sentry-test-panel";

// /admin/* is ADMIN-only (guarded by proxy.ts)
export default function SentryTestPage() {
  return (
    <section>
      <h1 className="text-3xl font-bold">Sentry test</h1>
      <p className="mt-2 text-slate-600">
        Trigger deliberate errors to confirm that monitoring and Session Replay work in production.
      </p>
      <div className="mt-6">
        <SentryTestPanel />
      </div>
    </section>
  );
}
