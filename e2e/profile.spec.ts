import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("add a skill from the home page, refresh, and it is still there", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  await page.goto("/");
  await page.getByRole("link", { name: "Career Profile", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Career Profile" })).toBeVisible();

  await page.getByLabel("Skill name").fill("TypeScript");
  await page.getByLabel("Status", { exact: true }).selectOption("self-reported");
  await page.getByRole("button", { name: "Add skill" }).click();

  const item = page.getByRole("listitem", { name: "TypeScript" });
  await expect(item.getByText("Self-reported")).toBeVisible();

  await item.getByLabel("Evidence description").fill("Built Career Center in TypeScript");
  // The UI updates optimistically; wait for the save that carries the evidence
  // before reloading, or the reload can abort it (same race as gap-analysis.spec).
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/profile") &&
      r.request().method() === "PUT" &&
      r.ok() &&
      (r.request().postData() ?? "").includes("Built Career Center in TypeScript"),
  );
  await item.getByRole("button", { name: "Add evidence" }).click();
  await expect(item.getByText("Built Career Center in TypeScript")).toBeVisible();
  await saved;

  await page.reload();

  const reloaded = page.getByRole("listitem", { name: "TypeScript" });
  await expect(reloaded.getByText("Self-reported")).toBeVisible();
  await expect(reloaded.getByText("Built Career Center in TypeScript")).toBeVisible();
});

test("removing the last evidence never turns a skill into a confirmed gap", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));
  await page.getByLabel("Skill name").fill("Docker");
  await page.getByRole("button", { name: "Add skill" }).click();

  const item = page.getByRole("listitem", { name: "Docker" });
  await item.getByLabel("Evidence description").fill("Containerized a side project");
  await item.getByRole("button", { name: "Add evidence" }).click();

  await item.getByRole("button", { name: /Edit/ }).click();
  await item.getByLabel("Status").selectOption("demonstrated");
  await item.getByRole("button", { name: "Save" }).click();
  await expect(item.getByText("Demonstrated", { exact: true })).toBeVisible();

  await item.getByRole("button", { name: "Remove evidence: Containerized a side project" }).click();
  await expect(item.getByText("Self-reported", { exact: true })).toBeVisible();
  await expect(item.getByText("Confirmed gap")).toHaveCount(0);
  // Scoped by text: during a cold compile the Next dev indicator also renders role="status" ("Compiling...").
  await expect(
    page.getByRole("status").filter({ hasText: "no longer Demonstrated" }),
  ).toBeVisible();
});

// PROF-1 (live QA 2026-12-14): an invalid evidence link was accepted on
// screen, then made every later save fail, and the edits were lost on reload.
test("an invalid evidence link is refused inline and later edits still persist", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));
  const saved = (name: string) =>
    page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/profile") &&
        r.request().method() === "PUT" &&
        r.ok() &&
        (r.request().postData() ?? "").includes(JSON.stringify(name)),
    );

  await page.getByLabel("Skill name", { exact: true }).fill("Python");
  let save = saved("Python");
  await page.getByRole("button", { name: "Add skill", exact: true }).click();
  await save;

  const python = page.getByRole("listitem", { name: "Python", exact: true });
  for (const link of ["not a url", "javascript:alert(1)"]) {
    await python.getByLabel("Evidence description", { exact: true }).fill("Course project");
    await python.getByLabel("Link (optional)", { exact: true }).fill(link);
    await python.getByRole("button", { name: "Add evidence", exact: true }).click();
    await expect(python.getByRole("alert")).toHaveText("Link must start with http:// or https://.");
    await expect(python.getByLabel("Link (optional)", { exact: true })).toHaveValue(link);
    await expect(python.getByText("No evidence yet.")).toBeVisible();
  }

  // An unrelated edit afterwards still saves and survives a reload.
  await page.getByLabel("Skill name", { exact: true }).fill("SQL");
  save = saved("SQL");
  await page.getByRole("button", { name: "Add skill", exact: true }).click();
  await save;
  await expect(page.getByText(/not saved/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("listitem", { name: "SQL", exact: true })).toBeVisible();
  await expect(python.getByText("No evidence yet.")).toBeVisible();
});

test("removing a skill asks first; Cancel keeps it, OK removes it (PROF-2)", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));
  await page.goto("/profile");
  await page.getByLabel("Skill name").fill("Kubernetes");
  await page.getByRole("button", { name: "Add skill" }).click();
  const item = page.getByRole("listitem", { name: "Kubernetes" });
  await expect(item).toBeVisible();

  const prompts: string[] = [];
  page.once("dialog", (d) => {
    prompts.push(d.message());
    void d.dismiss();
  });
  await item.getByRole("button", { name: "Remove Kubernetes" }).click();
  await expect(item).toBeVisible();
  expect(prompts[0]).toContain('"Kubernetes"');

  page.once("dialog", (d) => void d.accept());
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/profile") && r.request().method() === "PUT" && r.ok(),
  );
  await item.getByRole("button", { name: "Remove Kubernetes" }).click();
  await expect(item).toHaveCount(0);
  await saved;
  await page.reload();
  await expect(page.getByRole("listitem", { name: "Kubernetes" })).toHaveCount(0);
});

// PR #34 review (Partner B, live): following a main-navigation link discarded an
// unsubmitted skill edit. Next.js navigates client-side, so beforeunload never fired.
test("asks before main navigation discards an unsaved skill edit", async ({ page }, info) => {
  await signIn(page, testEmail(info));
  await page.getByLabel("Skill name").fill("Typescript");
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/profile") && r.request().method() === "PUT" && r.ok(),
  );
  await page.getByRole("button", { name: "Add skill" }).click();
  await saved;

  const item = page.getByRole("listitem", { name: "Typescript" });
  await item.getByRole("button", { name: "Edit Typescript" }).click();
  await item.getByLabel("Skill name").fill("TypeScript 5");

  const nav = page.getByRole("navigation", { name: "Main" });
  const dialogs: string[] = [];
  page.once("dialog", (d) => {
    dialogs.push(d.message());
    void d.dismiss();
  });
  await nav.getByRole("link", { name: "Job Center" }).click();
  await expect.poll(() => dialogs.length).toBe(1);
  expect(dialogs[0]).toMatch(/not saved/);
  await expect(page).toHaveURL(/\/profile$/);
  await expect(item.getByLabel("Skill name")).toHaveValue("TypeScript 5");

  page.once("dialog", (d) => void d.accept());
  await nav.getByRole("link", { name: "Job Center" }).click();
  await expect(page).toHaveURL(/\/jobs$/);
});
