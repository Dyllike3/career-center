import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";
test("portfolio suggestions require confirmation and survive reload", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  const job = await (
    await page.request.post("/api/jobs", { data: { title: "Portfolio target" } })
  ).json();
  await page.request.post(`/api/jobs/${job.data.id}/requirements`, {
    data: { requirements: [{ name: "SQL", importance: "required" }] },
  });
  await page.goto("/portfolio");
  await page.getByLabel("Target job", { exact: true }).selectOption(job.data.id);
  await page.getByRole("button", { name: "Generate suggestions", exact: true }).click();
  const choice = page.getByRole("checkbox", { name: "Clarify evidence for SQL", exact: true });
  await expect(choice).not.toBeChecked();
  await expect(
    page.getByRole("list", { name: "Saved recommendations", exact: true }).getByRole("listitem"),
  ).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Saved recommendations", exact: true }).getByRole("listitem"),
  ).toHaveCount(0);
  await page.getByLabel("Target job", { exact: true }).selectOption(job.data.id);
  await page.getByRole("button", { name: "Generate suggestions", exact: true }).click();
  await choice.check();
  await page.getByRole("button", { name: "Save selected recommendations", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Selected recommendations saved." }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Saved recommendations", exact: true }),
  ).toContainText("Clarify evidence for SQL");
});

test("portfolio improves the project created in Experience & Projects", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  const skillId = "aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1";
  expect(
    (
      await page.request.put("/api/profile", {
        data: {
          profile: {
            skills: [{ id: skillId, name: "SQL", status: "confirmed-gap", evidence: [] }],
          },
        },
      })
    ).ok(),
  ).toBe(true);
  const job = (
    await (await page.request.post("/api/jobs", { data: { title: "Shared A/B target" } })).json()
  ).data;
  expect(
    (
      await page.request.post(`/api/jobs/${job.id}/requirements`, {
        data: { requirements: [{ name: "SQL", importance: "required" }] },
      })
    ).ok(),
  ).toBe(true);
  await page.goto("/experience");
  const form = page.getByRole("form", { name: "Add project" });
  await form.getByLabel("Project name", { exact: true }).fill("Existing SQL demo");
  await form.getByRole("checkbox", { name: "SQL", exact: true }).check();
  const created = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/projects" && r.request().method() === "POST",
  );
  await form.getByRole("button", { name: "Add project", exact: true }).click();
  expect((await created).ok()).toBe(true);
  await expect(
    page.getByRole("listitem", { name: "Project: Existing SQL demo", exact: true }),
  ).toBeVisible();
  await page.goto("/portfolio");
  await page.getByLabel("Target job", { exact: true }).selectOption(job.id);
  const generated = page.waitForResponse(
    (r) =>
      new URL(r.url()).pathname === "/api/recommendations" &&
      r.request().method() === "GET" &&
      r.url().includes("targetJobId"),
  );
  await page.getByRole("button", { name: "Generate suggestions", exact: true }).click();
  expect((await generated).ok()).toBe(true);
  await page
    .getByRole("checkbox", { name: "Improve Existing SQL demo with SQL", exact: true })
    .check();
  const saved = page.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/recommendations" && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Save selected recommendations", exact: true }).click();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Saved recommendations", exact: true }),
  ).toContainText("Improve Existing SQL demo with SQL");
});
