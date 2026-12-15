import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

// PRIV-1 (live QA 2026-12-14): two fictional accounts in one browser profile.
// The target role of one account must never appear for the other.
test("a target role stays with its own account in a shared browser", async ({ page }, info) => {
  const alex = testEmail(info, "alex");
  const blake = testEmail(info, "blake");

  const signOut = async () => {
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.waitForURL(/\/login/);
  };

  await signIn(page, alex, "/gap-analysis");
  await expect(page.getByLabel("Required skill")).toBeEnabled();
  await page.getByLabel("Role name", { exact: true }).fill("AI Engineer Intern");
  await page.getByLabel("Required skill").fill("Python");
  await page.getByRole("button", { name: "Add requirement" }).click();
  await expect(page.getByRole("list", { name: "Requirements" })).toContainText("Python");
  await signOut();

  // A role left under the old shared key (before PRIV-1) must not reach Blake either.
  await page.evaluate(() =>
    localStorage.setItem(
      "career-center:target-role:v1",
      JSON.stringify({ name: "Shared legacy role", requirements: [] }),
    ),
  );
  await signIn(page, blake, "/gap-analysis");
  await expect(page.getByLabel("Required skill")).toBeEnabled();
  await expect(page.getByLabel("Role name", { exact: true })).toHaveValue("");
  await expect(page.getByRole("list", { name: "Requirements" })).toHaveCount(0);
  // Nothing in this browser's storage is readable under a shared key either.
  expect(
    await page.evaluate(() => localStorage.getItem("career-center:target-role:v1")),
  ).toBeNull();
  await signOut();

  await signIn(page, alex, "/gap-analysis");
  await expect(page.getByLabel("Role name", { exact: true })).toHaveValue("AI Engineer Intern");
  await expect(page.getByRole("list", { name: "Requirements" })).toContainText("Python");
});
