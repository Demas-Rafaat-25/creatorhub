// Central asset path resolver: every image path used by the app lives here,
// so a renamed file only has to be fixed in one place.

export const HOME_HERO_IMAGE = "/images/hero/home-hero.jpg";

export const DEFAULT_POST_COVER = "/images/posts/default.jpg";

const POST_COVERS: Record<string, string> = {
  "first-post": "/images/posts/first-post.jpg",
  "second-post": "/images/posts/second-post.jpg",
  "third-post": "/images/posts/third-post.jpg",
};

/** Returns the site-relative cover path for a post (falls back to a default cover). */
export function getPostCoverImage(slug: string): string {
  return POST_COVERS[slug] ?? DEFAULT_POST_COVER;
}
