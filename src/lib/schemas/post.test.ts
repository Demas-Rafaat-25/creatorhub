import { describe, it, expect } from "vitest";
import { PostSchema } from "./post";

describe("PostSchema Unit Tests", () => {
  it("passes validation for valid inputs", () => {
    const result = PostSchema.safeParse({
      title: "Valid Title",
      content: "This is sufficiently long post content.",
    });
    expect(result.success).toBe(true);
  });

  it("trims leading and trailing whitespace", () => {
    const result = PostSchema.safeParse({
      title: "   Padded Title   ",
      content: "   Padded content that is long enough.   ",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.title).toBe("Padded Title");
      expect(result.data.content).toBe("Padded content that is long enough.");
    }
  });

  it("measures length after trimming (whitespace-only title is rejected)", () => {
    const result = PostSchema.safeParse({
      title: "     ",
      content: "Valid content here",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.title).toContain(
        "Title must be at least 3 characters",
      );
    }
  });

  it("fails validation when title is under 3 characters", () => {
    const result = PostSchema.safeParse({ title: "Hi", content: "Valid content here" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.title).toContain(
        "Title must be at least 3 characters",
      );
      expect(result.error.flatten().fieldErrors.content).toBeUndefined();
    }
  });

  it("fails validation when content is under 10 characters", () => {
    const result = PostSchema.safeParse({ title: "Valid Title", content: "Too short" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.content).toContain(
        "Content must be at least 10 characters",
      );
    }
  });

  it("fails validation when title is longer than 100 characters", () => {
    const result = PostSchema.safeParse({
      title: "a".repeat(101),
      content: "Valid content here",
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.flatten().fieldErrors.title).toContain("Title is too long");
    }
  });

  it("accepts a title of exactly 100 characters", () => {
    const result = PostSchema.safeParse({
      title: "a".repeat(100),
      content: "Valid content here",
    });
    expect(result.success).toBe(true);
  });

  it("fails gracefully (without throwing) for an empty object", () => {
    expect(() => PostSchema.safeParse({})).not.toThrow();

    const result = PostSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      const { fieldErrors } = result.error.flatten();
      expect(fieldErrors.title?.length).toBeGreaterThan(0);
      expect(fieldErrors.content?.length).toBeGreaterThan(0);
    }
  });
});
