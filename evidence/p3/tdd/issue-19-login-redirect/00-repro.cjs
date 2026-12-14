// Reproduce the post-login redirect against a running server.
// Usage: node repro.cjs <baseURL>
// Kept as run for the 00/02 evidence (CommonJS, worktree-absolute path); only
// this lint directive was added afterwards.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { chromium } = require("E:/career-center-wt/login-redirect/node_modules/@playwright/test");
const base = process.argv[2] ?? "http://localhost:3200";

async function scenario(browser, name, start, viaHeaderLink) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(base + start);
  await page.waitForLoadState("networkidle");
  if (viaHeaderLink) {
    await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
    await page.waitForURL("**/login**");
  }
  const before = page.url();
  await page.getByLabel("Email").fill(`repro-${name}@example.com`);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForTimeout(4000);
  const h1 = await page.getByRole("heading", { level: 1 }).first().textContent();
  const signedIn = await page.getByRole("button", { name: "Sign out" }).count();
  console.log(JSON.stringify({ name, before, after: page.url(), h1, headerSignedIn: signedIn > 0 }));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await scenario(browser, "home-then-header-link", "/", true);
  await scenario(browser, "direct-login", "/login", false);
  await scenario(browser, "protected-next", "/jobs", false);
  await browser.close();
})();
