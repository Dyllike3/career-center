import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/lib/profile";
import { installProfileApi, type ProfileApiMock } from "@/test/profileApi";
import ProfilePage from "./page";

let api: ProfileApiMock;

function storedProfile() {
  return api.stored();
}

/** Render and wait until the profile has loaded from the API. */
async function renderPage() {
  render(<ProfilePage />);
  await waitFor(() => expect(screen.getByLabelText("Skill name")).toBeEnabled());
}

async function addSkill(name: string, status?: string) {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText("Skill name"));
  if (name) await user.type(screen.getByLabelText("Skill name"), name);
  if (status) await user.selectOptions(screen.getByLabelText("Status"), status);
  await user.click(screen.getByRole("button", { name: "Add skill" }));
  return user;
}

function skillItem(name: string) {
  return screen.getByRole("listitem", { name });
}

describe("Career Profile page", () => {
  beforeEach(() => {
    api = installProfileApi();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("adds a skill and persists it", async () => {
    await renderPage();
    await addSkill("TypeScript", "self-reported");
    const item = skillItem("TypeScript");
    expect(within(item).getByText("Self-reported")).toBeInTheDocument();
    await waitFor(() =>
      expect(storedProfile().skills).toMatchObject([{ name: "TypeScript", status: "self-reported" }]),
    );
  });

  it("rejects whitespace-only names with a visible message", async () => {
    await renderPage();
    await addSkill("   ");
    expect(screen.getByRole("alert")).toHaveTextContent("Skill name is required.");
    expect(storedProfile().skills).toEqual([]);
  });

  it("prevents duplicate names case-insensitively", async () => {
    await renderPage();
    await addSkill("TypeScript");
    await addSkill("  typescript ");
    expect(screen.getByRole("alert")).toHaveTextContent(/already in your profile/);
    expect(storedProfile().skills).toHaveLength(1);
  });

  it("does not offer Demonstrated for a new skill without evidence", async () => {
    await renderPage();
    const option = within(screen.getByLabelText("Status")).getByRole("option", {
      name: /Demonstrated/,
    });
    expect(option).toBeDisabled();
  });

  it("edits a skill's name and status", async () => {
    await renderPage();
    const user = await addSkill("Typescript");
    await user.click(within(skillItem("Typescript")).getByRole("button", { name: /Edit/ }));
    const item = skillItem("Typescript");
    await user.clear(within(item).getByLabelText("Skill name"));
    await user.type(within(item).getByLabelText("Skill name"), "TypeScript");
    await user.selectOptions(within(item).getByLabelText("Status"), "confirmed-gap");
    await user.click(within(item).getByRole("button", { name: "Save" }));
    expect(within(skillItem("TypeScript")).getByText("Confirmed gap")).toBeInTheDocument();
  });

  it("removes a skill", async () => {
    await renderPage();
    const user = await addSkill("Docker");
    await user.click(within(skillItem("Docker")).getByRole("button", { name: /Remove Docker/ }));
    expect(screen.queryByRole("listitem", { name: "Docker" })).not.toBeInTheDocument();
    await waitFor(() => expect(storedProfile().skills).toEqual([]));
  });

  it("downgrades to Self-reported with an explanation when the last evidence is removed", async () => {
    await renderPage();
    const user = await addSkill("TypeScript");
    let item = skillItem("TypeScript");
    await user.type(within(item).getByLabelText("Evidence description"), "Built Career Center");
    await user.type(within(item).getByLabelText("Link (optional)"), "https://example.com");
    await user.click(within(item).getByRole("button", { name: "Add evidence" }));
    expect(within(item).getByRole("link", { name: "https://example.com" })).toBeInTheDocument();

    await user.click(within(item).getByRole("button", { name: /Edit/ }));
    item = skillItem("TypeScript");
    await user.selectOptions(within(item).getByLabelText("Status"), "demonstrated");
    await user.click(within(item).getByRole("button", { name: "Save" }));
    expect(within(skillItem("TypeScript")).getByText("Demonstrated")).toBeInTheDocument();

    await user.click(
      within(skillItem("TypeScript")).getByRole("button", {
        name: "Remove evidence: Built Career Center",
      }),
    );
    item = skillItem("TypeScript");
    expect(within(item).getByText("Self-reported")).toBeInTheDocument();
    expect(within(item).queryByText("Confirmed gap")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      /no longer Demonstrated because its last evidence item was removed/,
    );
    await waitFor(() => expect(storedProfile().skills[0].status).toBe("self-reported"));
  });

  it("loads existing skills from the server", async () => {
    const existing: Profile = {
      skills: [{ id: "11111111-1111-4111-8111-111111111111", name: "SQL", status: "unknown", evidence: [] }],
    };
    api = installProfileApi(existing);
    await renderPage();
    expect(within(skillItem("SQL")).getByText("Unknown")).toBeInTheDocument();
  });

  it("shows an error and keeps the form disabled when the profile cannot be loaded", async () => {
    api = installProfileApi({ skills: [] }, { failLoad: true });
    render(<ProfilePage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Could not load your profile/);
    expect(screen.getByLabelText("Skill name")).toBeDisabled();
  });

  it("keeps the edit visible, says it is unsaved, and saves it on Retry", async () => {
    await renderPage();
    await addSkill("TypeScript");
    await waitFor(() => expect(storedProfile().skills).toHaveLength(1));

    api.failNextSave();
    const user = await addSkill("Docker");
    expect(await screen.findByRole("alert")).toHaveTextContent(/not saved/);
    expect(skillItem("Docker")).toBeInTheDocument();
    expect(storedProfile().skills.map((s) => s.name)).toEqual(["TypeScript"]);

    await user.click(screen.getByRole("button", { name: "Retry saving" }));
    await waitFor(() => expect(storedProfile().skills.map((s) => s.name)).toEqual(["TypeScript", "Docker"]));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("a later successful save also stores an earlier unsaved change", async () => {
    await renderPage();
    api.failNextSave();
    await addSkill("A");
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await addSkill("B");
    await waitFor(() => expect(storedProfile().skills.map((s) => s.name)).toEqual(["A", "B"]));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("sends skills in the order the user saved them, even for quick successive edits", async () => {
    await renderPage();
    await addSkill("A");
    await addSkill("B");
    await addSkill("C");
    await waitFor(() => expect(storedProfile().skills.map((s) => s.name)).toEqual(["A", "B", "C"]));
    expect(api.saves()).toBe(3);
  });
});
