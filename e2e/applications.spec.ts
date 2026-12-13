import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";
test("application stage, date and notes persist and filter", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));
  await page.goto("/applications");
  await page.getByLabel("Company", { exact: true }).fill("Example Corp");
  await page.getByLabel("Role", { exact: true }).fill("Frontend Engineer");
  await page
    .getByRole("button", { name: "Add application", exact: true })
    .click();
  await expect(
    page.getByRole("listitem", {
      name: "Example Corp: Frontend Engineer",
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", {
      name: "Edit Example Corp: Frontend Engineer",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Application stage", { exact: true })
    .selectOption("interviewing");
  await page.getByLabel("Applied on", { exact: true }).fill("2026-12-13");
  await page
    .getByLabel("Application notes", { exact: true })
    .fill("Fictional: interview scheduled");
  await page
    .getByRole("button", { name: "Save application changes", exact: true })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Application saved." }),
  ).toBeVisible();
  await page.reload();
  const item = page.getByRole("listitem", {
    name: "Example Corp: Frontend Engineer",
    exact: true,
  });
  await expect(item).toContainText("Stage: interviewing");
  await expect(item).toContainText("2026-12-13");
  await expect(item).toContainText("Fictional: interview scheduled");
  await page
    .getByLabel("Filter by stage", { exact: true })
    .selectOption("offer");
  await expect(item).toHaveCount(0);
  await page
    .getByLabel("Filter by stage", { exact: true })
    .selectOption("interviewing");
  await expect(item).toBeVisible();
});
