import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const PAGE_SIZE = 5;

export type DashboardPost = {
  id: string;
  title: string;
  slug: string;
  content: string;
  published: boolean;
  createdAt: string; // ISO string: safe to pass from Server to Client Components
  authorName: string;
};

export type DashboardPostsResult = {
  posts: DashboardPost[];
  total: number;
  page: number; // clamped to a valid page
  pageCount: number;
};

export async function getDashboardPosts({
  q,
  page,
}: {
  q: string;
  page: number;
}): Promise<DashboardPostsResult> {
  const where: Prisma.PostWhereInput = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" } },
          { content: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const total = await db.post.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pageCount);

  const rows = await db.post.findMany({
    where,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    skip: (safePage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { author: { select: { name: true, email: true } } },
  });

  return {
    posts: rows.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      content: p.content,
      published: p.published,
      createdAt: p.createdAt.toISOString(),
      authorName: p.author.name ?? p.author.email ?? "Unknown",
    })),
    total,
    page: safePage,
    pageCount,
  };
}
