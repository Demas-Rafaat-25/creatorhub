import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

// Mock the I/O boundaries only: session, database and Next's cache API
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { post: { create: vi.fn() } } }));

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { createPost } from "./post-actions";

const mockAuth = auth as unknown as Mock;
const mockCreate = db.post.create as unknown as Mock;
const mockRevalidatePath = revalidatePath as unknown as Mock;

function makeFormData(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) formData.append(key, value);
  return formData;
}

function sessionFor(role: "ADMIN" | "EDITOR" | "VIEWER") {
  return {
    user: { id: "user-123", name: "Test User", email: "test@creatorhub.dev", role },
    expires: "2099-01-01T00:00:00.000Z",
  };
}

const validFields = {
  title: "My Brand New Post",
  content: "This is a perfectly valid post body.",
};

describe("createPost Server Action", () => {
  beforeEach(() => {
    mockAuth.mockReset();
    mockCreate.mockReset();
  });

  describe("authentication and authorization", () => {
    it("returns an authentication error and never touches Prisma when signed out", async () => {
      mockAuth.mockResolvedValue(null);

      const result = await createPost(null, makeFormData(validFields));

      expect(result.formError).toMatch(/signed in/i);
      expect(result.success).toBeUndefined();
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("rejects a session that has no user id", async () => {
      mockAuth.mockResolvedValue({ user: { name: "Ghost" }, expires: "2099-01-01" });

      const result = await createPost(null, makeFormData(validFields));

      expect(result.formError).toMatch(/signed in/i);
      expect(mockCreate).not.toHaveBeenCalled();
    });

    it("rejects VIEWER accounts (defense in depth) without querying Prisma", async () => {
      mockAuth.mockResolvedValue(sessionFor("VIEWER"));

      const result = await createPost(null, makeFormData(validFields));

      expect(result.formError).toMatch(/not allowed/i);
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });
  });

  describe("payload validation", () => {
    beforeEach(() => {
      mockAuth.mockResolvedValue(sessionFor("EDITOR"));
    });

    it("returns Zod field errors for an invalid payload and does not insert", async () => {
      const result = await createPost(null, makeFormData({ title: "Hi", content: "short" }));

      expect(result.success).toBeUndefined();
      expect(result.errors.title).toContain("Title must be at least 3 characters");
      expect(result.errors.content).toContain("Content must be at least 10 characters");
      expect(mockCreate).not.toHaveBeenCalled();
      expect(mockRevalidatePath).not.toHaveBeenCalled();
    });

    it("echoes the submitted values so the form can keep the user's input", async () => {
      const result = await createPost(null, makeFormData({ title: "Hi", content: "short" }));

      expect(result.values).toEqual({ title: "Hi", content: "short" });
    });

    it("handles a completely empty FormData without throwing", async () => {
      const result = await createPost(null, new FormData());

      expect(result.errors.title?.length).toBeGreaterThan(0);
      expect(result.errors.content?.length).toBeGreaterThan(0);
      expect(mockCreate).not.toHaveBeenCalled();
    });
  });

  describe("happy path", () => {
    it("creates the post for the authenticated author and revalidates the route", async () => {
      mockAuth.mockResolvedValue(sessionFor("EDITOR"));
      mockCreate.mockResolvedValue({ id: "post-1" });

      const result = await createPost(null, makeFormData(validFields));

      expect(result).toEqual({ success: true, errors: {} });
      expect(mockCreate).toHaveBeenCalledTimes(1);
      expect(mockCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: "My Brand New Post",
          content: "This is a perfectly valid post body.",
          authorId: "user-123",
          published: true,
          slug: expect.stringMatching(/^my-brand-new-post-[0-9a-f]{8}$/),
        }),
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/dashboard/posts");
    });

    it("stores trimmed values", async () => {
      mockAuth.mockResolvedValue(sessionFor("ADMIN"));
      mockCreate.mockResolvedValue({ id: "post-2" });

      await createPost(
        null,
        makeFormData({ title: "  Padded Title  ", content: "  Padded content body here.  " }),
      );

      expect(mockCreate).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: "Padded Title",
          content: "Padded content body here.",
        }),
      });
    });

    it("generates a different slug each time for the same title", async () => {
      mockAuth.mockResolvedValue(sessionFor("EDITOR"));
      mockCreate.mockResolvedValue({ id: "post-3" });

      await createPost(null, makeFormData(validFields));
      await createPost(null, makeFormData(validFields));

      const slugs = mockCreate.mock.calls.map((call) => call[0].data.slug);
      expect(new Set(slugs).size).toBe(2);
    });
  });

  describe("database failures", () => {
    it("returns a friendly error instead of throwing when Prisma fails", async () => {
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      mockAuth.mockResolvedValue(sessionFor("EDITOR"));
      mockCreate.mockRejectedValue(new Error("connection refused"));

      const result = await createPost(null, makeFormData(validFields));

      expect(result.formError).toMatch(/could not save/i);
      expect(result.success).toBeUndefined();
      expect(mockRevalidatePath).not.toHaveBeenCalled();

      consoleError.mockRestore();
    });
  });
});
