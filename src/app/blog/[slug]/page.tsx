import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/posts";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  return (
    <article>
      <h1 className="text-3xl font-bold">{post.title}</h1>
      <p className="mt-2 text-sm text-slate-500">
        {post.author} · {post.date}
      </p>
      <p className="mt-6 text-slate-700">{post.content}</p>
      <p className="mt-8 text-xs text-slate-400">Viewing Article: {slug}</p>
    </article>
  );
}
