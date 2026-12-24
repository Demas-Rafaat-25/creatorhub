import { expect, test } from "@playwright/test";

test.describe("CreatorHub Publishing Flow", () => {
  test("authenticated editor can create and publish a post", async ({ page }) => {
    // 1. Sign in (callbackUrl makes Auth.js land on the dashboard)
    await page.goto("/api/auth/signin?callbackUrl=%2Fdashboard");
    await page.getByLabel("Email").fill("editor@creatorhub.dev");
    await page.getByLabel("Password").fill("editor123");
    await page.getByRole("button", { name: /sign in with credentials/i }).click();

    // 2. Navigate to Dashboard Posts
    await expect(page).toHaveURL("/dashboard");
    await page.goto("/dashboard/posts");

    // 3. Create Post (unique title so repeat runs never collide)
    const uniqueTitle = `Automated Post ${Date.now()}`;
    await page.getByLabel(/title/i).fill(uniqueTitle);
    await page
      .getByLabel(/content/i)
      .fill("This post was published via Playwright E2E automation.");
    await page.getByRole("button", { name: /publish post/i }).click();

    // 4. Assert success feedback and that the new post is on the feed
    await expect(page.getByText(/post published/i)).toBeVisible();
    await expect(page.getByRole("cell", { name: uniqueTitle })).toBeVisible();
  });
});
