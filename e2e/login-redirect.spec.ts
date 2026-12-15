import { expect, test, type Page } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

/**
 * Issue 19: after a successful sign-in the user stayed on the login form
 * (header already signed in). In a production build, <Link> prefetches
 * private pages while the visitor is signed out and caches the proxy's
 * redirect to /login; the client-side router.replace() then reused it.
 * These tests follow the real path (home page links, client navigation), so
 * they only reproduce the bug against `next build && next start`; under
 * `next dev` (no prefetching) they guard the behavior.
 */

async function submitSignIn(page: Page, email: string, password: string = crypto.randomUUID()) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  const login = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/auth/login" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  return login;
}

test("signing in from the home page's header link lands on the profile", async ({ page }, info) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle"); // let production prefetches finish
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();

  expect((await submitSignIn(page, testEmail(info))).ok()).toBe(true);

  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByRole("heading", { level: 1, name: "Career Profile" })).toBeVisible();
});

test("a protected page opened from a home page link is where sign-in returns", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("link", { name: "Career Interview" }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Finterview$/);

  expect((await submitSignIn(page, testEmail(info))).ok()).toBe(true);

  await expect(page).toHaveURL(/\/interview$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toHaveCount(0);
});

test("a failed sign-in stays on the form with an error", async ({ page }, info) => {
  await page.goto("/login");
  const res = await submitSignIn(page, testEmail(info), "short");
  expect(res.ok()).toBe(false);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("signed-in visitors to /login and /signup are sent on", async ({ page }, info) => {
  await signIn(page, testEmail(info));

  await page.goto("/login");
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto("/signup");
  await expect(page).toHaveURL(/\/profile$/);

  await page.goto("/login?next=%2Fjobs");
  await expect(page).toHaveURL(/\/jobs$/);

  await page.goto("/login?next=%2F%2Fevil.example");
  await expect(page).toHaveURL(/^http:\/\/localhost:\d+\/profile$/);
});
