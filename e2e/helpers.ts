import { expect, type Page, type TestInfo } from "@playwright/test";

/** A unique fictional email per test, so parallel tests never share data. */
export function testEmail(info: TestInfo, who = "user"): string {
  const slug = `${info.titlePath.join("-")}-${info.repeatEachIndex}-${info.retry}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(-40);
  return `${who}-${slug}@example.com`;
}

/** Sign in through the dev sign-in form (memory backend) and land on `next`. */
export async function signIn(page: Page, email: string, next = "/profile") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const destination = new URL(next, page.url()).href;
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  // Route compilation can exceed an assertion's five-second window. Await the
  // actual login acknowledgement and navigation, not a delay or a retry.
  const login = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/auth/login" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  expect((await login).ok()).toBe(true);
  // Compare complete URLs literally: destination text must never become regex syntax.
  await page.waitForURL((url) => url.href === destination);
  await expect(page).toHaveURL(destination);
}
