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
