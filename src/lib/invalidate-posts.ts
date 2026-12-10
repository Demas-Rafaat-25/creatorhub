import { revalidateTag } from "next/cache";

export async function purgePostsCache() {
  // Next.js 16 profile-aware revalidation: tag + profile (two arguments)
  revalidateTag("posts", "hours");
}
