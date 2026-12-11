import { auth } from "@/auth";
import { PostsDashboard } from "@/components/dashboard/posts-dashboard";
import { PAGE_SIZE, getDashboardPosts } from "@/lib/dashboard-posts";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function DashboardPostsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Server Component: read the URL, query PostgreSQL through Prisma
  const sp = await searchParams;
  const q = first(sp.q)?.trim() ?? "";
  const requestedPage = Number.parseInt(first(sp.page) ?? "1", 10);
  const page = Number.isFinite(requestedPage) && requestedPage >= 1 ? requestedPage : 1;
  const currentTab = first(sp.tab) === "settings" ? "settings" : "posts";

  const [session, result] = await Promise.all([
    auth(),
    getDashboardPosts({ q, page }),
  ]);

  return (
    <section>
      <h1 className="text-3xl font-bold">Posts</h1>
      <p className="mt-2 text-muted-foreground">
        Search, browse and preview your content.
      </p>
      <div className="mt-6">
        <PostsDashboard
          posts={result.posts}
          total={result.total}
          page={result.page}
          pageCount={result.pageCount}
          pageSize={PAGE_SIZE}
          currentTab={currentTab}
          defaultDisplayName={session?.user?.name ?? ""}
        />
      </div>
    </section>
  );
}
