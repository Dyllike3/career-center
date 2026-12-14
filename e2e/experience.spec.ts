import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("experience & projects: add an experience and a linked project, still there after refresh", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));

  // A profile skill to link the project to.
  await page.getByLabel("Skill name").fill("TypeScript");
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/profile") &&
      r.request().method() === "PUT" &&
      r.ok() &&
      (r.request().postData() ?? "").includes(JSON.stringify("TypeScript")),
  );
  await page.getByRole("button", { name: "Add skill" }).click();
  await saved;

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Experience & Projects" })
    .click();
  await page.waitForURL("**/experience");
  await expect(
    page.getByRole("heading", { level: 1, name: "Experience & Projects" }),
  ).toBeVisible();

  const expForm = page.getByRole("form", { name: "Add experience" });
  await expForm.getByLabel("Job title", { exact: true }).fill("Software Engineering Intern");
  await expForm.getByLabel("Organization", { exact: true }).fill("Example Corp");
  await expForm.getByLabel("Start date", { exact: true }).fill("2025-06-01");
  await expForm.getByRole("button", { name: "Add experience", exact: true }).click();
  await expect(
    page.getByRole("listitem", { name: "Experience: Software Engineering Intern, Example Corp" }),
  ).toBeVisible();

  const projForm = page.getByRole("form", { name: "Add project" });
  await projForm.getByLabel("Project name", { exact: true }).fill("Career Center");
  await projForm
    .getByLabel("Project link", { exact: true })
    .fill("https://example.com/career-center");
  await projForm.getByRole("checkbox", { name: "TypeScript", exact: true }).check();
  await projForm.getByRole("button", { name: "Add project", exact: true }).click();
  const project = page.getByRole("listitem", { name: "Project: Career Center" });
  await expect(project.getByText("Skills: TypeScript")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("listitem", { name: "Experience: Software Engineering Intern, Example Corp" }),
  ).toBeVisible();
  await expect(
    page.getByRole("listitem", { name: "Project: Career Center" }).getByText("Skills: TypeScript"),
  ).toBeVisible();

  // Linking the project did not change the skill.
  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Profile", exact: true })
    .click();
  const ts = page.getByRole("listitem", { name: "TypeScript", exact: true });
  await expect(ts.getByText("No evidence yet.")).toBeVisible();
});
