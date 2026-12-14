import { expect, test, type Page } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

async function addSkill(page: Page, name: string, status: string) {
  await page.getByLabel("Skill name", { exact: true }).fill(name);
  await page.getByLabel("Status", { exact: true }).selectOption(status);
  await page.getByRole("button", { name: "Add skill", exact: true }).click();
  await expect(page.getByRole("listitem", { name, exact: true })).toBeVisible();
}

test("analyze a saved job against the profile: every category, Unknown is not a gap, edits show up", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));
  await addSkill(page, "TypeScript", "self-reported");
  const ts = page.getByRole("listitem", { name: "TypeScript", exact: true });
  await ts
    .getByLabel("Evidence description", { exact: true })
    .fill("Built Career Center in TypeScript");
  await ts.getByRole("button", { name: "Add evidence", exact: true }).click();
  await ts.getByRole("button", { name: "Edit TypeScript", exact: true }).click();
  await ts.getByLabel("Status", { exact: true }).selectOption("demonstrated");
  await ts.getByRole("button", { name: "Save", exact: true }).click();
  await addSkill(page, "React", "self-reported");
  await addSkill(page, "Kubernetes", "confirmed-gap");

  // Save a job and its (user-confirmed) requirements from the AI proposals.
  await page.goto("/jobs");
  await page.getByLabel("Job title").fill("Platform Engineer");
  await page
    .getByLabel("Job description")
    .fill("Required: TypeScript, React.\nNice to have: Docker.\nWe use Kubernetes.");
  await page.getByRole("button", { name: "Add job" }).click();
  const item = page.getByRole("listitem", { name: "Platform Engineer" });
  await item.getByRole("button", { name: "Find requirements" }).click();
  for (const name of ["TypeScript", "React", "Docker", "Kubernetes"]) {
    await item.getByRole("checkbox", { name, exact: true }).check();
  }
  await item.getByRole("button", { name: "Save selected requirements" }).click();
  await expect(item.getByRole("list", { name: "Saved requirements" })).toBeVisible();

  await page.goto("/gap-analysis");
  await page.getByLabel("Saved job", { exact: true }).selectOption({ label: "Platform Engineer" });
  const region = (name: string) =>
    page.getByRole("region", { name: `Job requirements: ${name}`, exact: true });
  await expect(region("Demonstrated").getByText("TypeScript", { exact: true })).toBeVisible();
  await expect(region("Self-reported").getByText("React", { exact: true })).toBeVisible();
  await expect(region("Confirmed gap").getByText("Kubernetes", { exact: true })).toBeVisible();
  // Missing from the profile → Unknown, never a confirmed gap.
  await expect(region("Unknown").getByText("Docker", { exact: true })).toBeVisible();
  await expect(region("Confirmed gap").getByText("Docker", { exact: true })).toHaveCount(0);

  // A profile change shows up on the next analysis (nothing is stored).
  await page.goto("/profile");
  await addSkill(page, "Docker", "self-reported");
  await page.goto("/gap-analysis");
  await page.getByLabel("Saved job", { exact: true }).selectOption({ label: "Platform Engineer" });
  await expect(region("Self-reported").getByText("Docker", { exact: true })).toBeVisible();
  await expect(region("Unknown").getByText("Docker", { exact: true })).toHaveCount(0);
});
