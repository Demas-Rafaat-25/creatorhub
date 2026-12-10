import Link from "next/link";
import { getFeaturedCreators, getPostFeed } from "@/lib/posts";

export default async function BlogIndexPage() {
  // Independent requests: run them concurrently
  const [posts, creators] = await Promise.all([
    getPostFeed(),
    getFeaturedCreators(),
  ]);

  return (
    <section>
      <h1 className="text-3xl font-bold">Blog</h1>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <article key={p.slug} className="rounded border border-slate-200 p-4">
            <h2 className="text-lg font-semibold">
              <Link href={`/blog/${p.slug}`} className="hover:underline">
                {p.title}
              </Link>
            </h2>
            <p className="mt-2 text-sm text-slate-600">{p.excerpt}</p>
            <p className="mt-3 text-xs text-slate-500">
              {p.author} · {p.date}
            </p>
          </article>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-semibold">Featured creators</h2>
      <ul className="mt-3 space-y-1 text-sm">
        {creators.map((c) => (
          <li key={c.id}>
            {c.name} <span className="text-slate-500">{c.handle}</span> ·{" "}
            {c.posts} posts
          </li>
        ))}
      </ul>
    </section>
  );
}
