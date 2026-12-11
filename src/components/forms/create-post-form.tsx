"use client";

import { useActionState, useOptimistic } from "react";
import { createPost } from "@/app/actions/post-actions";
import { SubmitButton } from "@/components/forms/submit-button";

type PostListItem = {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  pending?: boolean;
};

export function CreatePostForm({ posts }: { posts: PostListItem[] }) {
  const [state, formAction] = useActionState(createPost, null);

  const [optimisticPosts, addOptimisticPost] = useOptimistic<
    PostListItem[],
    PostListItem
  >(posts, (current, newPost) => [newPost, ...current]);

  function handleAction(formData: FormData) {
    // Instantly show a dimmed "Saving…" item before the server responds
    addOptimisticPost({
      slug: `optimistic-${Date.now()}`,
      title: String(formData.get("title") ?? ""),
      excerpt: "Saving…",
      author: "You",
      date: "",
      pending: true,
    });
    return formAction(formData);
  }

  return (
    <div className="space-y-8">
      <form action={handleAction} className="space-y-4" noValidate>
        <div>
          <label htmlFor="title" className="block text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            name="title"
            type="text"
            defaultValue={state?.values?.title}
            aria-invalid={Boolean(state?.errors?.title)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
          {state?.errors?.title && (
            <p className="mt-1 text-sm text-red-600">{state.errors.title[0]}</p>
          )}
        </div>

        <div>
          <label htmlFor="content" className="block text-sm font-medium">
            Content
          </label>
          <textarea
            id="content"
            name="content"
            rows={5}
            defaultValue={state?.values?.content}
            aria-invalid={Boolean(state?.errors?.content)}
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
          />
          {state?.errors?.content && (
            <p className="mt-1 text-sm text-red-600">
              {state.errors.content[0]}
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

      <section>
        <h2 className="text-xl font-semibold">Your posts</h2>
        <ul className="mt-3 space-y-3">
          {optimisticPosts.map((p) => (
            <li
              key={p.slug}
              className={`rounded border border-slate-200 p-3 ${
                p.pending ? "opacity-50" : ""
              }`}
            >
              <p className="font-medium">{p.title}</p>
              <p className="text-sm text-slate-600">
                {p.pending ? "Saving…" : p.excerpt}
              </p>
              {!p.pending && (
                <p className="mt-1 text-xs text-slate-500">
                  {p.author} · {p.date}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
