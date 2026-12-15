import { expect, test, type Page } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

async function addSkill(page: Page, name: string, status: string) {
  await page.getByLabel("Skill name", { exact: true }).fill(name);
  await page.getByLabel("Status", { exact: true }).selectOption(status);
  // The list updates optimistically; wait for the save itself, or a navigation
  // right after the last add can abort the PUT (seen under parallel load).
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/profile") &&
      r.request().method() === "PUT" &&
      r.ok() &&
      // Saves are queued and send the whole profile: wait for the one that includes this skill.
      (r.request().postData() ?? "").includes(JSON.stringify(name)),
  );
  await page.getByRole("button", { name: "Add skill", exact: true }).click();
  await expect(page.getByRole("listitem", { name, exact: true })).toBeVisible();
  await saved;
}

test("profile → requirements → results, persisted across refresh", async ({ page }, info) => {
  // Profile: one skill per status path.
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

  // Gap Analysis, reached from the home page.
  await page.goto("/");
  await page
    .getByRole("list", { name: "Modules" })
    .getByRole("link", { name: "Gap Analysis", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Gap Analysis" })).toBeVisible();
  await page.getByLabel("Role name", { exact: true }).fill("Frontend Engineer");
  for (const name of ["TypeScript", "React", "Kubernetes", "Docker"]) {
    await page.getByLabel("Required skill", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Add requirement", exact: true }).click();
  }

  const check = async () => {
    const region = (name: string) => page.getByRole("region", { name, exact: true });
    await expect(region("Demonstrated").getByText("TypeScript", { exact: true })).toBeVisible();
    await expect(region("Self-reported").getByText("React", { exact: true })).toBeVisible();
    await expect(region("Confirmed gap").getByText("Kubernetes", { exact: true })).toBeVisible();
    // Missing from the profile → Unknown, never a confirmed gap.
    await expect(region("Unknown").getByText("Docker", { exact: true })).toBeVisible();
    await expect(region("Confirmed gap").getByText("Docker", { exact: true })).toHaveCount(0);
    await expect(region("Needs clarification")).toContainText(
      "Do you have experience with Docker? Add it to your profile with evidence.",
    );
  };

  await check();
  await page.reload();
  await expect(page.getByLabel("Role name", { exact: true })).toHaveValue("Frontend Engineer");
  await check();
});
