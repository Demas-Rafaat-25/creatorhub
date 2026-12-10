import { getPostFeed } from "@/lib/posts";
import { getUserStats } from "@/lib/dashboard";

export default async function DashboardPage() {
  // Fetch independent streams concurrently
  const [stats, posts] = await Promise.all([getUserStats(), getPostFeed()]);

  const cards: { label: string; value: number }[] = [
    { label: "Total views", value: stats.totalViews },
    { label: "Followers", value: stats.followers },
    { label: "Drafts", value: stats.drafts },
    { label: "Published posts", value: posts.length },
  ];

  return (
    <section>
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded border border-slate-200 p-4">
            <p className="text-sm text-slate-500">{c.label}</p>
            <p className="mt-1 text-2xl font-bold">
              {c.value.toLocaleString("en-US")}
            </p>
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-xl font-semibold">Recent posts</h2>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
        {posts.map((p) => (
          <li key={p.slug}>{p.title}</li>
        ))}
      </ul>
    </section>
  );
}
