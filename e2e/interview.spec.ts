import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("interview: answer with an example, accept it, and the profile shows the evidence", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info));

  // A skill the profile cannot show yet.
  await page.getByLabel("Skill name").fill("Docker");
  await page.getByLabel("Status", { exact: true }).selectOption("unknown");
  // The list updates optimistically; wait for the save before navigating away.
  const saved = page.waitForResponse(
    (r) =>
      r.url().endsWith("/api/profile") &&
      r.request().method() === "PUT" &&
      r.ok() &&
      // Saves are queued and send the whole profile: wait for the one that includes this skill.
      (r.request().postData() ?? "").includes(JSON.stringify("Docker")),
  );
  await page.getByRole("button", { name: "Add skill" }).click();
  await expect(page.getByRole("listitem", { name: "Docker" }).getByText("Unknown")).toBeVisible();
  await saved;

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Interview" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Career Interview" })).toBeVisible();

  const current = page.getByRole("region", { name: "Current question" });
  await expect(current.getByRole("heading", { name: /Have you used Docker\?/ })).toBeVisible();
  await current.getByRole("button", { name: "I've used it", exact: true }).click();

  // Exactly one follow-up asks for a concrete example.
  await expect(current.getByRole("heading", { name: /example of using Docker/ })).toBeVisible();
  await current.getByLabel("Your example").fill("Containerized the Example Corp test runner");
  await current.getByRole("button", { name: "Save example", exact: true }).click();

  // The answer is a pending proposal; it survives a refresh.
  const proposal = page.getByRole("listitem", { name: "Proposal: Docker" });
  await expect(
    proposal.getByText("Add evidence: Containerized the Example Corp test runner"),
  ).toBeVisible();
  await page.reload();
  await expect(proposal).toBeVisible();

  await proposal.getByRole("button", { name: "Accept Docker", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Docker updated in your profile." }),
  ).toBeVisible();

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: "Profile", exact: true })
    .click();
  const docker = page.getByRole("listitem", { name: "Docker", exact: true });
  await expect(docker.getByText("Self-reported")).toBeVisible();
  await expect(docker.getByText("Containerized the Example Corp test runner")).toBeVisible();
});
