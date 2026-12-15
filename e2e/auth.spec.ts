import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("signed-out visitors are sent to sign in, then back to the page they wanted", async ({
  page,
}, info) => {
  await page.goto("/gap-analysis");
  await expect(page).toHaveURL(/\/login\?next=%2Fgap-analysis$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();

  const email = testEmail(info);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  const login = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/auth/login" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  expect((await login).ok()).toBe(true);
  await page.waitForURL("**/gap-analysis");

  await expect(page).toHaveURL(/\/gap-analysis$/);
  const header = page.getByRole("banner").first();
  await expect(header.getByText(email)).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Profile" }),
  ).toBeVisible();
});

test("each user only sees their own profile", async ({ browser }, info) => {
  const alice = await browser.newContext();
  const bob = await browser.newContext();
  const a = await alice.newPage();
  const b = await bob.newPage();

  await signIn(a, testEmail(info, "alice"));
  await a.getByLabel("Skill name", { exact: true }).fill("Rust");
  await a.getByRole("button", { name: "Add skill", exact: true }).click();
  await expect(a.getByRole("listitem", { name: "Rust", exact: true })).toBeVisible();

  await signIn(b, testEmail(info, "bob"));
  await expect(b.getByText(/No skills yet/)).toBeVisible();
  await expect(b.getByRole("listitem", { name: "Rust", exact: true })).toHaveCount(0);

  // Bob saves his own profile...
  await b.getByLabel("Skill name", { exact: true }).fill("Go");
  await b.getByRole("button", { name: "Add skill", exact: true }).click();
  await expect(b.getByRole("listitem", { name: "Go", exact: true })).toBeVisible();

  // ...which neither replaces nor leaks into Alice's.
  await a.reload();
  await expect(a.getByRole("listitem", { name: "Rust", exact: true })).toBeVisible();
  await expect(a.getByRole("listitem", { name: "Go", exact: true })).toHaveCount(0);

  await alice.close();
  await bob.close();
});

test("sign out ends the session", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fprofile$/);
});

test("the API rejects signed-out requests with a JSON 401", async ({ request }) => {
  const res = await request.get("/api/profile");
  expect(res.status()).toBe(401);
  expect(await res.json()).toMatchObject({ error: { code: "unauthorized" } });
});
