import { expect, test } from "@playwright/test";
import { ALEX_RIVERA_RESUME } from "../src/lib/fixtures/resumes";
import { signIn, testEmail } from "./helpers";

test("resume import: review AI suggestions, add only the chosen ones", async ({ page }, info) => {
  await signIn(page, testEmail(info), "/resume-import");
  await expect(page.getByRole("heading", { level: 1, name: "Resume Import" })).toBeVisible();

  await page.getByLabel("Resume text").fill(ALEX_RIVERA_RESUME);
  await page.getByRole("button", { name: "Extract skills" }).click();

  const ts = page.getByRole("group", { name: "Proposed skill: TypeScript" });
  await expect(ts).toBeVisible();
  await expect(ts.getByLabel("Evidence")).toHaveValue(/TypeScript dashboard/);
  const python = page.getByRole("group", { name: "Proposed skill: Python" });
  await expect(python.getByLabel("Status")).toHaveValue("self-reported");

  // Proposals start unselected (opt-in): nothing is ticked for the user.
  const groups = page.getByRole("group", { name: /^Proposed skill: / });
  const count = await groups.count();
  for (let i = 0; i < count; i++)
    await expect(groups.nth(i).getByRole("checkbox")).not.toBeChecked();
  await ts.getByRole("checkbox").check();
  await python.getByRole("checkbox").check();

  await page.getByRole("button", { name: "Add selected skills to profile" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Added 2 skills" })).toBeVisible();

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Profile" })
    .click();
  await expect(page.getByRole("listitem", { name: "TypeScript", exact: true })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Python", exact: true })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Docker", exact: true })).toHaveCount(0);
});
