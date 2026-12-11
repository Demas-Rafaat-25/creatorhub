import { z } from "zod";

export const PostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title is too long"),
  content: z
    .string()
    .trim()
    .min(10, "Content must be at least 10 characters"),
});

export type PostFormValues = z.infer<typeof PostSchema>;

// Shape returned by the createPost Server Action (consumed by useActionState)
export type PostFormState = {
  success?: boolean;
  formError?: string;
  errors: {
    title?: string[];
    content?: string[];
  };
  // Echo of the submitted input so the form can keep it after a failed submit
  values?: { title: string; content: string };
};
