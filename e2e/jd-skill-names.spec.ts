import { expect, test } from "@playwright/test";
import { signIn, testEmail } from "./helpers";

test("QA-1: explicitly correct real-output-shaped proposals, persist quotes and match exact skills", async ({
  page,
}, info) => {
  await signIn(page, testEmail(info), "/jobs");
  const description =
    "Experience with React. 1+ year of experience with TypeScript. React Native and machine learning are preferred.";
  const created = await page.request.post("/api/jobs", {
    data: { title: "QA35 Developer", description },
  });
  expect(created.status()).toBe(201);
  const job = (await created.json()).data;
  const profile = {
    skills: ["React", "TypeScript"].map((name, i) => ({
      id: `11111111-1111-4111-8111-11111111111${i}`,
      name,
      status: "demonstrated",
      evidence: [
        {
          id: `22222222-2222-4222-8222-22222222222${i}`,
          text: `Built fictional ${name} interfaces.`,
        },
      ],
    })),
  };
  expect((await page.request.put("/api/profile", { data: { profile } })).status()).toBe(200);
  // Mock only the model boundary: subsequent acceptance, reload and analysis use real routes.
  await page.route(`**/api/jobs/${job.id}/extract-requirements`, (route) =>
    route.fulfill({
      json: {
        data: {
          requirements: [
            {
              name: "Experience with React",
              importance: "required",
              sourceQuote: "Experience with React.",
              alreadySaved: false,
            },
            {
              name: "1+ year of experience with TypeScript",
              importance: "required",
              sourceQuote: "1+ year of experience with TypeScript.",
              alreadySaved: false,
            },
            {
              name: "React Native",
              importance: "preferred",
              sourceQuote: "React Native and machine learning are preferred.",
              alreadySaved: false,
            },
            {
              name: "machine learning",
              importance: "preferred",
              sourceQuote: "React Native and machine learning are preferred.",
              alreadySaved: false,
            },
          ],
          rejected: [],
        },
      },
    }),
  );
  await page.reload();
  const item = page.getByRole("listitem", { name: "QA35 Developer", exact: true });
  await item.getByRole("button", { name: "Find requirements", exact: true }).click();
  expect((await (await page.request.get(`/api/jobs/${job.id}`)).json()).data.requirements).toEqual(
    [],
  );
  for (const name of [
    "Experience with React",
    "1+ year of experience with TypeScript",
    "React Native",
    "machine learning",
  ]) {
    await expect(item.getByRole("checkbox", { name, exact: true })).not.toBeChecked();
    await item.getByRole("checkbox", { name, exact: true }).check();
  }
  await item.getByRole("button", { name: "Save selected requirements", exact: true }).click();
  await expect(item.getByRole("alert")).toContainText("concise skill name");
  await item
    .getByRole("textbox", { name: "Skill name for Experience with React", exact: true })
    .fill("React");
  await item
    .getByRole("textbox", {
      name: "Skill name for 1+ year of experience with TypeScript",
      exact: true,
    })
    .fill("TypeScript");
  const saved = page.waitForResponse(
    (r) => r.url().endsWith(`/api/jobs/${job.id}/requirements`) && r.request().method() === "POST",
  );
  await item.getByRole("button", { name: "Save selected requirements", exact: true }).click();
  expect((await saved).ok()).toBe(true);
  await page.reload();
  const stored = (await (await page.request.get(`/api/jobs/${job.id}`)).json()).data.requirements;
  expect(stored.map((r: { name: string }) => r.name)).toEqual([
    "React",
    "TypeScript",
    "React Native",
    "machine learning",
  ]);
  expect(stored[1].sourceQuote).toBe("1+ year of experience with TypeScript.");
  await page.goto("/gap-analysis");
  await page
    .getByRole("combobox", { name: "Saved job", exact: true })
    .selectOption({ label: "QA35 Developer" });
  const region = (name: string) =>
    page.getByRole("region", { name: `Job requirements: ${name}`, exact: true });
  for (const name of ["React", "TypeScript"])
    await expect(region("Demonstrated").getByText(name, { exact: true })).toBeVisible();
  for (const name of ["React Native", "machine learning"])
    await expect(region("Unknown").getByText(name, { exact: true })).toBeVisible();
  await expect(region("Confirmed gap").getByText("machine learning", { exact: true })).toHaveCount(
    0,
  );
});
