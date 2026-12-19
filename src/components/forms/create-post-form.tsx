"use client";

import { useActionState, useOptimistic } from "react";
import { createPost } from "@/app/actions/post-actions";
import { SubmitButton } from "@/components/forms/submit-button";

type PendingPost = { id: string; title: string };

// Persisted posts are rendered by the posts table; only in-flight ones live here
const NO_PENDING_POSTS: PendingPost[] = [];

export function CreatePostForm({ noValidate = false }: { noValidate?: boolean }) {
  const [state, formAction] = useActionState(createPost, null);

  const [pendingPosts, addPendingPost] = useOptimistic<PendingPost[], PendingPost>(
    NO_PENDING_POSTS,
    (current, newPost) => [newPost, ...current],
  );

  function handleAction(formData: FormData) {
    // Instantly show a dimmed "Saving…" item before the server responds
    addPendingPost({
      id: `pending-${Date.now()}`,
      title: String(formData.get("title") ?? ""),
    });
    return formAction(formData);
  }

  const titleError = state?.errors?.title?.[0];
  const contentError = state?.errors?.content?.[0];

  return (
    <div className="space-y-4">
      <form
        action={handleAction}
        aria-label="Create post"
        noValidate={noValidate}
        className="space-y-4"
      >
        <div>
          <label htmlFor="title" className="block text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            required
            minLength={3}
            defaultValue={state?.values?.title}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? "title-error" : undefined}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
          {titleError && (
            <p id="title-error" role="alert" className="mt-1 text-sm text-red-600">
              {titleError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="content" className="block text-sm font-medium">
            Content
          </label>
          <textarea
            id="content"
            name="content"
            rows={4}
            required
            minLength={10}
            defaultValue={state?.values?.content}
            aria-invalid={Boolean(contentError)}
            aria-describedby={contentError ? "content-error" : undefined}
            className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
          />
          {contentError && (
            <p id="content-error" role="alert" className="mt-1 text-sm text-red-600">
              {contentError}
            </p>
          )}
        </div>

        <SubmitButton />

        {state?.formError && (
          <p className="text-sm text-red-600" role="alert">
            {state.formError}
          </p>
        )}

        {state?.success && (
          <p className="text-sm text-green-700" role="status">
            Post published successfully!
          </p>
        )}
      </form>

      {pendingPosts.length > 0 && (
        <ul aria-label="Pending posts" className="space-y-2">
          {pendingPosts.map((p) => (
            <li key={p.id} className="rounded-md border p-3 opacity-50">
              <p className="font-medium">{p.title}</p>
              <p className="text-sm text-muted-foreground">Saving…</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
