import { expect, test } from "@playwright/test";

test("home page loads with the Career Center title", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Career Center");
  await expect(
    page.getByRole("heading", { level: 1, name: "Career Center" }),
  ).toBeVisible();
});
