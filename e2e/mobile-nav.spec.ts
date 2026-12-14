import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test.use({ viewport: { width: 375, height: 812 } });

test("at 375 px every main navigation link fits on screen (UI-1)", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  const nav = page.getByRole("navigation", { name: "Main" });
  const links = nav.getByRole("link");
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) {
    await expect(link).toBeInViewport({ ratio: 1 });
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});
