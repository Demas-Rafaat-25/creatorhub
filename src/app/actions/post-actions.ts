"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { type PostFormState, PostSchema } from "@/lib/schemas/post";

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createPost(
  _previousState: PostFormState | null,
  formData: FormData,
): Promise<PostFormState> {
  // Defense in depth: never rely on proxy.ts alone. Check the session here too.
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return { errors: {}, formError: "You must be signed in to publish a post." };
  }

  const role = session.user.role;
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

  try {
    await db.post.create({
      data: {
        title: result.data.title,
        content: result.data.content,
        // random suffix keeps the unique slug collision-free without an extra query
        slug: `${slugify(result.data.title) || "post"}-${crypto.randomUUID().slice(0, 8)}`,
        published: true,
        authorId: userId,
      },
    });
  } catch (error) {
    console.error("createPost failed:", error);
    return {
      errors: {},
      formError: "Could not save your post. Please try again.",
      values: result.data,
    };
  }

  // Trigger UI refresh
  revalidatePath("/dashboard/posts");
  revalidatePath("/blog");

  return { success: true, errors: {} };
}
