import { expect, type Page, type TestInfo } from "@playwright/test";

/** A unique fictional email per test, so parallel tests never share data. */
export function testEmail(info: TestInfo, who = "user"): string {
  const slug = `${info.titlePath.join("-")}-${info.repeatEachIndex}-${info.retry}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(-40);
  return `${who}-${slug}@example.com`;
}

/** Sign in through the dev sign-in form (memory backend) and land on `next`. */
export async function signIn(page: Page, email: string, next = "/profile") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[/]/g, "\\/")}$`));
}
