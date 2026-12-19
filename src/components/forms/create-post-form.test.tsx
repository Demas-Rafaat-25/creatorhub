import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";
import { createPost } from "@/app/actions/post-actions";
import type { PostFormState } from "@/lib/schemas/post";
import { CreatePostForm } from "./create-post-form";

// Mock the Server Action boundary: no Auth.js or Prisma is loaded in JSDOM
vi.mock("@/app/actions/post-actions", () => ({ createPost: vi.fn() }));

const mockCreatePost = createPost as unknown as Mock;

describe("CreatePostForm Integration Tests", () => {
  beforeEach(() => {
    mockCreatePost.mockReset();
  });

  it("displays field errors when server validation fails", async () => {
    mockCreatePost.mockResolvedValue({
      errors: { title: ["Title must be at least 3 characters"] },
      values: { title: "Hi", content: "" },
    } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    const titleInput = screen.getByRole("textbox", { name: /title/i });
    const submitBtn = screen.getByRole("button", { name: /publish/i });

    await user.type(titleInput, "Hi");
    await user.click(submitBtn);

    expect(
      await screen.findByText(/title must be at least 3 characters/i),
    ).toBeInTheDocument();
  });

  it("exposes the error accessibly and keeps what the user typed", async () => {
    mockCreatePost.mockResolvedValue({
      errors: { title: ["Title must be at least 3 characters"] },
      values: { title: "Hi", content: "" },
    } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    const titleInput = screen.getByRole("textbox", { name: /title/i });
    await user.type(titleInput, "Hi");
    await user.click(screen.getByRole("button", { name: /publish/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /title must be at least 3 characters/i,
    );
    expect(titleInput).toBeInvalid();
    expect(titleInput).toHaveAccessibleDescription(/title must be at least 3 characters/i);
    expect(titleInput).toHaveValue("Hi");
  });

  it("shows an error under the content field as well", async () => {
    mockCreatePost.mockResolvedValue({
      errors: { content: ["Content must be at least 10 characters"] },
      values: { title: "Valid Title", content: "short" },
    } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    await user.type(screen.getByRole("textbox", { name: /title/i }), "Valid Title");
    await user.type(screen.getByRole("textbox", { name: /content/i }), "short");
    await user.click(screen.getByRole("button", { name: /publish/i }));

    expect(
      await screen.findByText(/content must be at least 10 characters/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: /content/i })).toBeInvalid();
    expect(screen.getByRole("textbox", { name: /title/i })).toBeValid();
  });

  it("submits what the user typed to the action", async () => {
    mockCreatePost.mockResolvedValue({ success: true, errors: {} } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    await user.type(screen.getByRole("textbox", { name: /title/i }), "My Post");
    await user.type(
      screen.getByRole("textbox", { name: /content/i }),
      "A body that is long enough.",
    );
    await user.click(screen.getByRole("button", { name: /publish/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(/post published/i);
    expect(mockCreatePost).toHaveBeenCalledTimes(1);

    const [previousState, formData] = mockCreatePost.mock.calls[0] as [
      PostFormState | null,
      FormData,
    ];
    expect(previousState).toBeNull();
    expect(formData.get("title")).toBe("My Post");
    expect(formData.get("content")).toBe("A body that is long enough.");
  });

  it("clears the inputs after a successful publish", async () => {
    mockCreatePost.mockResolvedValue({ success: true, errors: {} } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    await user.type(screen.getByRole("textbox", { name: /title/i }), "My Post");
    await user.type(
      screen.getByRole("textbox", { name: /content/i }),
      "A body that is long enough.",
    );
    await user.click(screen.getByRole("button", { name: /publish/i }));
    await screen.findByRole("status");

    expect(screen.getByRole("textbox", { name: /title/i })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: /content/i })).toHaveValue("");
  });

  it("shows a form-level error returned by the action", async () => {
    mockCreatePost.mockResolvedValue({
      errors: {},
      formError: "You must be signed in to publish a post.",
    } satisfies PostFormState);

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    await user.type(screen.getByRole("textbox", { name: /title/i }), "My Post");
    await user.type(
      screen.getByRole("textbox", { name: /content/i }),
      "A body that is long enough.",
    );
    await user.click(screen.getByRole("button", { name: /publish/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/signed in/i);
  });

  it("disables the submit button and shows 'Publishing…' while the action is pending", async () => {
    let resolveAction!: (value: PostFormState) => void;
    mockCreatePost.mockReturnValue(
      new Promise<PostFormState>((resolve) => {
        resolveAction = resolve;
      }),
    );

    const user = userEvent.setup();
    render(<CreatePostForm noValidate />);

    await user.type(screen.getByRole("textbox", { name: /title/i }), "Slow Post");
    await user.type(
      screen.getByRole("textbox", { name: /content/i }),
      "A body that is long enough.",
    );
    await user.click(screen.getByRole("button", { name: /publish/i }));

    // While the request is in flight
    const pendingButton = await screen.findByRole("button", { name: /publishing/i });
    expect(pendingButton).toBeDisabled();

    // ...an optimistic, dimmed item is shown immediately
    const pendingList = screen.getByRole("list", { name: /pending posts/i });
    expect(within(pendingList).getByText("Slow Post")).toBeInTheDocument();
    expect(within(pendingList).getByText(/saving/i)).toBeInTheDocument();

    // The server responds
    await act(async () => {
      resolveAction({ success: true, errors: {} });
    });

    expect(await screen.findByRole("button", { name: /publish post/i })).toBeEnabled();
    expect(screen.queryByRole("list", { name: /pending posts/i })).not.toBeInTheDocument();
  });

  describe("native HTML validation", () => {
    it("renders novalidate on the form when the noValidate prop is set", () => {
      render(<CreatePostForm noValidate />);

      expect(screen.getByRole("form", { name: /create post/i })).toHaveAttribute("novalidate");
    });

    it("keeps native validation on by default", () => {
      render(<CreatePostForm />);

      expect(screen.getByRole("form", { name: /create post/i })).not.toHaveAttribute("novalidate");
    });

    it("blocks the submit before the action runs when native validation is on", async () => {
      const user = userEvent.setup();
      render(<CreatePostForm />);

      await user.type(screen.getByRole("textbox", { name: /title/i }), "Hi");
      await user.click(screen.getByRole("button", { name: /publish/i }));

      // The browser refused to submit, so the server never saw "Hi"
      expect(mockCreatePost).not.toHaveBeenCalled();
    });
  });
});
