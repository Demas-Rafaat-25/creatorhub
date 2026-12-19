import { cacheLife, cacheTag } from "next/cache";
import { getAllPosts, type Post } from "@/lib/posts-store";
import { getPostCoverImage } from "@/lib/post-images";

export type { Post };

export type PostWithCover = Post & { coverImage: string };

export type Creator = {
  id: string;
  name: string;
  handle: string;
  posts: number;
};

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
  return getAllPosts();
}

export async function getFeaturedCreators(): Promise<Creator[]> {
  "use cache";
  cacheLife("creators");
  cacheTag("creators");

  await delay(500);
  return MOCK_CREATORS;
}

export async function getPostBySlug(slug: string): Promise<PostWithCover | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");
  cacheTag(`post-${slug}`);

  await delay(500);
  const all = await getAllPosts();
  const post = all.find((p) => p.slug === slug);
  return post ? { ...post, coverImage: getPostCoverImage(post.slug) } : null;
}
