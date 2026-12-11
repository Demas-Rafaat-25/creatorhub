"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded bg-slate-900 px-5 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "Publishing..." : "Publish Post"}
    </button>
  );
}
