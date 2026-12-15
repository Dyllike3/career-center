import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";
test("budgeted plan persists task progress", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  const job = (
    await (await page.request.post("/api/jobs", { data: { title: "Plan target" } })).json()
  ).data;
  await page.request.post(`/api/jobs/${job.id}/requirements`, {
    data: { requirements: [{ name: "SQL", importance: "required" }] },
  });
  const recs = (await (await page.request.get(`/api/recommendations?targetJobId=${job.id}`)).json())
    .data;
  await page.request.post("/api/recommendations", {
    data: { targetJobId: job.id, proposalIds: [recs[0].id] },
  });
  await page.goto("/planner");
  await page.getByRole("checkbox", { name: /Clarify evidence for SQL/ }).check();
  await page.getByLabel("Hours per week", { exact: true }).fill("1");
  await page.getByLabel("Weeks", { exact: true }).fill("2");
  await page.getByLabel("Start date", { exact: true }).fill("2026-12-14");
  await page.getByRole("button", { name: "Create plan", exact: true }).click();
  await expect(page.getByRole("region", { name: "Plan 1", exact: true })).toContainText(
    "1 hours/week for 2 weeks",
  );
  await page.reload();
  const status = page.getByLabel("Task status: Clarify evidence for SQL — part 1", { exact: true });
  const updated = page.waitForResponse(
    (r) => new URL(r.url()).pathname.endsWith("/items") && r.request().method() === "POST",
  );
  await status.selectOption("done");
  expect((await updated).ok()).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: "Task updated." })).toBeVisible();
  await page.reload();
  await expect(status).toHaveValue("done");
});
