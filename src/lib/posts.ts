import { cacheLife, cacheTag } from "next/cache";

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  content: string;
};

export type Creator = {
  id: string;
  name: string;
  handle: string;
  posts: number;
};

const MOCK_POSTS: Post[] = [
  {
    slug: "first-post",
    title: "My First Post",
    excerpt: "Kicking off CreatorHub with a first look at the platform.",
    author: "Sara Ahmed",
    date: "2026-11-01",
    content:
      "Welcome to CreatorHub. This is the very first article published on the platform.",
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

const MOCK_CREATORS: Creator[] = [
  { id: "1", name: "Sara Ahmed", handle: "@sara", posts: 24 },
  { id: "2", name: "Omar Khaled", handle: "@omar", posts: 17 },
  { id: "3", name: "Mona Hassan", handle: "@mona", posts: 12 },
];

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function getPostFeed(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  // Simulated DB / API fetch
  await delay(800);
  return MOCK_POSTS;
}

export async function getFeaturedCreators(): Promise<Creator[]> {
  "use cache";
  cacheLife("creators");
  cacheTag("creators");

  await delay(500);
  return MOCK_CREATORS;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");
  cacheTag(`post-${slug}`);

  await delay(500);
  return MOCK_POSTS.find((p) => p.slug === slug) ?? null;
}
