"use server";

import { revalidatePath, updateTag } from "next/cache";
import { PostSchema, type PostFormState } from "@/lib/schemas/post";
import { insertPublishedPost } from "@/lib/posts-store";
import { auth } from "@/auth";

export async function createPost(
  previousState: PostFormState | null,
  formData: FormData,
): Promise<PostFormState> {
  // Defense in depth: never rely on proxy.ts alone. Verify the role here too.
  const session = await auth();
  const role = session?.user?.role;
  if (role !== "ADMIN" && role !== "EDITOR") {
    return { errors: {}, formError: "You are not allowed to publish posts." };
  }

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
