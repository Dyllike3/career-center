import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("signed-out visitors are sent to sign in before the Job Center", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page).toHaveURL(/\/login\?next=%2Fjobs$/);
});

test("add, reload, edit, and delete a target job", async ({ page }, info) => {
  await signIn(page, testEmail(info), "/jobs");
  await expect(page.getByRole("heading", { level: 1, name: "Job Center" })).toBeVisible();
  await expect(page.getByText("No target jobs yet.")).toBeVisible();

  await page.getByLabel("Job title").fill("Frontend Engineer");
  await page.getByLabel("Company").fill("Example Corp");
  await page.getByLabel("Job URL").fill("https://example.com/jobs/frontend");
  await page.getByLabel("Job description").fill("Required: TypeScript, React.");
  await page.getByRole("button", { name: "Add job" }).click();

  const item = page.getByRole("listitem", { name: "Frontend Engineer" });
  await expect(item.getByText("Example Corp")).toBeVisible();

  await page.reload();
  const reloaded = page.getByRole("listitem", { name: "Frontend Engineer" });
  await expect(reloaded.getByText("Example Corp")).toBeVisible();
  await reloaded.getByText("Show description").click();
  await expect(reloaded.getByText("Required: TypeScript, React.")).toBeVisible();

  await reloaded.getByRole("button", { name: "Edit" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Edit job" })).toBeVisible();
  await page.getByLabel("Job title").fill("Senior Frontend Engineer");
  await page.getByRole("button", { name: "Save changes" }).click();
  const renamed = page.getByRole("listitem", {
    name: "Senior Frontend Engineer",
  });
  await expect(renamed).toBeVisible();

  await renamed.getByRole("button", { name: "Delete" }).click();
  await renamed.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText("No target jobs yet.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("No target jobs yet.")).toBeVisible();
});

test("a rejected job keeps what the user typed", async ({ page }, info) => {
  await signIn(page, testEmail(info), "/jobs");
  await page.getByLabel("Job title").fill("Analyst");
  await page.getByLabel("Job URL").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Add job" }).click();
  // Next.js adds its own role="alert" route announcer, so scope to the message we expect.
  await expect(page.getByRole("alert").filter({ hasText: "http" })).toBeVisible();
  await expect(page.getByLabel("Job title")).toHaveValue("Analyst");
});

test("each user only sees their own jobs", async ({ browser }, info) => {
  const alice = await (await browser.newContext()).newPage();
  await signIn(alice, testEmail(info, "alice"), "/jobs");
  await alice.getByLabel("Job title").fill("Alice's secret target");
  await alice.getByRole("button", { name: "Add job" }).click();
  await expect(alice.getByRole("listitem", { name: "Alice's secret target" })).toBeVisible();

  const bob = await (await browser.newContext()).newPage();
  await signIn(bob, testEmail(info, "bob"), "/jobs");
  await expect(bob.getByText("No target jobs yet.")).toBeVisible();
  await expect(bob.getByText("Alice's secret target")).toHaveCount(0);

  // Bob cannot reach Alice's job by id either: API answers 404, not 403.
  const jobs = await (await alice.request.get("/api/jobs")).json();
  const aliceJobId = jobs.data[0].id as string;
  expect((await bob.request.get(`/api/jobs/${aliceJobId}`)).status()).toBe(404);
  expect((await bob.request.delete(`/api/jobs/${aliceJobId}`)).status()).toBe(404);
  expect((await alice.request.get(`/api/jobs/${aliceJobId}`)).status()).toBe(200);
});

test("job description markup is shown as text, never executed", async ({ page }, info) => {
  await signIn(page, testEmail(info), "/jobs");
  await page.getByLabel("Job title").fill("Markup test");
  await page
    .getByLabel("Job description")
    .fill('<img src=x onerror="window.__pwned=true"> Required: Go');
  await page.getByRole("button", { name: "Add job" }).click();
  const item = page.getByRole("listitem", { name: "Markup test" });
  await item.getByText("Show description").click();
  await expect(item.getByText("<img src=x")).toBeVisible();
  expect(
    await page.evaluate(() => (window as unknown as { __pwned?: boolean }).__pwned),
  ).toBeUndefined();
});

test("find, select, save, reload, and remove requirements (AI proposes, user confirms)", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info), "/jobs");
  await page.getByLabel("Job title").fill("Platform Engineer");
  await page
    .getByLabel("Job description")
    .fill("Required: TypeScript, React.\nNice to have: GraphQL.");
  await page.getByRole("button", { name: "Add job" }).click();

  const item = page.getByRole("listitem", { name: "Platform Engineer" });
  await item.getByRole("button", { name: "Find requirements" }).click();
  await expect(item.getByText(/not saved until you select/i)).toBeVisible();
  await expect(item.getByRole("checkbox", { name: "TypeScript" })).not.toBeChecked();

  // Nothing is saved before the user confirms.
  await page.reload();
  const fresh = page.getByRole("listitem", { name: "Platform Engineer" });
  await expect(fresh.getByRole("list", { name: "Saved requirements" })).toHaveCount(0);

  await fresh.getByRole("button", { name: "Find requirements" }).click();
  await fresh.getByRole("checkbox", { name: "React" }).check();
  await fresh.getByRole("button", { name: "Save selected requirements" }).click();
  const saved = fresh.getByRole("list", { name: "Saved requirements" });
  await expect(saved.getByText("React", { exact: true })).toBeVisible();

  await page.reload();
  const again = page.getByRole("listitem", { name: "Platform Engineer" });
  await expect(
    again.getByRole("list", { name: "Saved requirements" }).getByText("React", { exact: true }),
  ).toBeVisible();

  const removed = page.waitForResponse(
    (r) => r.url().includes("/requirements/") && r.request().method() === "DELETE",
  );
  await again.getByRole("button", { name: "Remove React" }).click();
  expect((await removed).ok()).toBe(true);
  await expect(again.getByRole("list", { name: "Saved requirements" })).toHaveCount(0);
});
