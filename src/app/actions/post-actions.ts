"use server";

import { revalidatePath, updateTag } from "next/cache";
import { PostSchema, type PostFormState } from "@/lib/schemas/post";
import { insertPublishedPost } from "@/lib/posts-store";

export async function createPost(
  previousState: PostFormState | null,
  formData: FormData,
): Promise<PostFormState> {
  const rawData = Object.fromEntries(formData);
  const result = PostSchema.safeParse(rawData);

  if (!result.success) {
    return {
      errors: result.error.flatten().fieldErrors,
      values: {
        title: String(rawData.title ?? ""),
        content: String(rawData.content ?? ""),
      },
    };
  }

  // Persist post
  await insertPublishedPost(result.data);

  // Expire the cached 'posts' data right away (read-your-own-writes),
  // then trigger the route-level UI refresh
  updateTag("posts");
  revalidatePath("/dashboard/posts");
  revalidatePath("/blog");

  return { success: true, errors: {} };
}
