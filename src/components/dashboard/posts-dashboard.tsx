"use client";

import { debounce, parseAsInteger, useQueryState } from "nuqs";
import { Activity, useState, useTransition } from "react";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { SettingsForm } from "@/components/dashboard/settings-form";
import { CreatePostForm } from "@/components/forms/create-post-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { DashboardPost } from "@/lib/dashboard-posts";
import { cn } from "@/lib/utils";

type Tab = "posts" | "settings";

type PostsDashboardProps = {
  posts: DashboardPost[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  currentTab: Tab;
  defaultDisplayName: string;
};

function buildHref(tab: Tab, q: string, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  if (tab === "settings") params.set("tab", "settings");
  const qs = params.toString();
  return `/dashboard/posts${qs ? `?${qs}` : ""}`;
}

export function PostsDashboard({
  posts,
  total,
  page,
  pageCount,
  pageSize,
  currentTab,
  defaultDisplayName,
}: PostsDashboardProps) {
  const [isPending, startTransition] = useTransition();

  // Sync 'q' and 'page' with the URL. shallow: false makes every change
  // re-run the Server Component so the table gets fresh data from Prisma.
  const [query, setQuery] = useQueryState("q", {
    defaultValue: "",
    shallow: false,
    startTransition,
    limitUrlUpdates: debounce(300),
  });
  const [, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1).withOptions({ shallow: false, startTransition }),
  );

  const [selected, setSelected] = useState<DashboardPost | null>(null);

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="space-y-4">
      <DashboardNav
        items={[
          { label: "Posts", href: buildHref("posts", query, page), active: currentTab === "posts" },
          {
            label: "Settings",
            href: buildHref("settings", query, page),
            active: currentTab === "settings",
          },
        ]}
      />

      {/* Posts tab: hidden (not unmounted) while Settings is visible */}
      <Activity mode={currentTab === "posts" ? "visible" : "hidden"}>
        <section aria-label="Posts library" className="space-y-4">
          <div className="rounded-md border p-4">
            <h2 className="mb-3 text-lg font-semibold">New post</h2>
            <CreatePostForm />
          </div>

          <input
            type="search"
            aria-label="Filter posts"
            placeholder="Filter posts..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value || null);
              setPage(1); // reset to page 1 on every new filter
            }}
            className="w-full max-w-sm rounded-md border bg-background px-4 py-2 text-sm"
          />

          <div className={cn("rounded-md border transition-opacity", isPending && "opacity-60")}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Author</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {posts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                      No posts match your filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  posts.map((post) => (
                    <TableRow key={post.id}>
                      <TableCell className="font-medium">{post.title}</TableCell>
                      <TableCell>{post.authorName}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "rounded px-2 py-0.5 text-xs font-semibold",
                            post.published
                              ? "bg-green-100 text-green-700"
                              : "bg-amber-100 text-amber-700",
                          )}
                        >
                          {post.published ? "Published" : "Draft"}
                        </span>
                      </TableCell>
                      <TableCell>{post.createdAt.slice(0, 10)}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setSelected(post)}>
                          Preview
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              Showing {from}–{to} of {total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-muted-foreground">
                Page {page} of {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pageCount}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </section>
      </Activity>

      {/* Settings tab: stays mounted in memory, so uncommitted inputs survive */}
      <Activity mode={currentTab === "settings" ? "visible" : "hidden"}>
        <section aria-label="Settings">
          <SettingsForm defaultDisplayName={defaultDisplayName} />
        </section>
      </Activity>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.title}</DialogTitle>
            <DialogDescription>
              {selected?.authorName} · {selected?.published ? "Published" : "Draft"} ·{" "}
              {selected?.createdAt.slice(0, 10)}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm">{selected?.content}</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
