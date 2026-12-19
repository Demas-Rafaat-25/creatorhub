import { Suspense } from "react";
import { auth } from "@/auth";
import { PostsDashboard } from "@/components/dashboard/posts-dashboard";
import { PAGE_SIZE, getDashboardPosts } from "@/lib/dashboard-posts";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

// Server Component: the page shell is static, the data part streams in
export default function DashboardPostsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <section>
      <h1 className="text-3xl font-bold">Posts</h1>
      <p className="mt-2 text-muted-foreground">
        Search, browse and preview your content.
      </p>
      <div className="mt-6">
        <Suspense fallback={<PostsSkeleton />}>
          <PostsContent searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

// Reads the URL and queries PostgreSQL through Prisma (request-time data)
async function PostsContent({ searchParams }: { searchParams: SearchParams }) {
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
    <PostsDashboard
      posts={result.posts}
      total={result.total}
      page={result.page}
      pageCount={result.pageCount}
      pageSize={PAGE_SIZE}
      currentTab={currentTab}
      defaultDisplayName={session?.user?.name ?? ""}
    />
  );
}

function PostsSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true">
      <div className="h-8 w-48 rounded bg-slate-200" />
      <div className="h-40 w-full rounded bg-slate-200" />
      <div className="h-64 w-full rounded bg-slate-200" />
    </div>
  );
}
