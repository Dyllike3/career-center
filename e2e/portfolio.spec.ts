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
