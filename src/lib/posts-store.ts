import type { PostFormValues } from "@/lib/schemas/post";

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  content: string;
};

const SEED_POSTS: Post[] = [
  {
    slug: "first-post",
    title: "My First Post",
    excerpt: "Kicking off CreatorHub with a first look at the platform.",
    author: "Sara Ahmed",
    date: "2026-11-01",
    content: "Welcome to CreatorHub. This is the very first article published on the platform.",
  },
  {
    slug: "second-post",
    title: "Second Post",
    excerpt: "How explicit caching works in Next.js 16.",
    author: "Omar Khaled",
    date: "2026-11-08",
    content:
      "Next.js 16 makes caching explicit: nothing is cached until you opt in with 'use cache'.",
  },
  {
    slug: "third-post",
    title: "Third Post",
    excerpt: "Tags, profiles and revalidation in practice.",
    author: "Mona Hassan",
    date: "2026-11-15",
    content:
      "Use cacheTag to label cached data and revalidateTag to refresh it when content changes.",
  },
];

// In-memory storage. Kept on globalThis so it survives hot reloads in dev
// and is shared between the different server bundles.
const globalForStore = globalThis as unknown as { __creatorhubPosts?: Post[] };
globalForStore.__creatorhubPosts ??= [...SEED_POSTS];
const posts: Post[] = globalForStore.__creatorhubPosts;

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function uniqueSlug(title: string): string {
  const base = slugify(title) || `post-${Date.now()}`;
  let slug = base;
  let n = 2;
  while (posts.some((p) => p.slug === slug)) {
    slug = `${base}-${n++}`;
  }
  return slug;
}

export async function getAllPosts(): Promise<Post[]> {
  // Newest first
  return [...posts].reverse();
}

export async function insertPublishedPost(data: PostFormValues): Promise<Post> {
  const post: Post = {
    slug: uniqueSlug(data.title),
    title: data.title,
    excerpt: data.content.length > 100 ? `${data.content.slice(0, 100)}…` : data.content,
    author: "You",
    date: new Date().toISOString().slice(0, 10),
    content: data.content,
  };
  posts.push(post);
  return post;
}
