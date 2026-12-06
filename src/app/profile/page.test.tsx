import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { parseProfile, STORAGE_KEY } from "@/lib/profile";
import ProfilePage from "./page";

function storedProfile() {
  return parseProfile(window.localStorage.getItem(STORAGE_KEY));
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
    window.localStorage.clear();
  });

  it("adds a skill and persists it", async () => {
    render(<ProfilePage />);
    await addSkill("TypeScript", "self-reported");
    const item = skillItem("TypeScript");
    expect(within(item).getByText("Self-reported")).toBeInTheDocument();
    expect(storedProfile().skills).toMatchObject([{ name: "TypeScript", status: "self-reported" }]);
  });

  it("rejects whitespace-only names with a visible message", async () => {
    render(<ProfilePage />);
    await addSkill("   ");
    expect(screen.getByRole("alert")).toHaveTextContent("Skill name is required.");
    expect(storedProfile().skills).toEqual([]);
  });

  it("prevents duplicate names case-insensitively", async () => {
    render(<ProfilePage />);
    await addSkill("TypeScript");
    await addSkill("  typescript ");
    expect(screen.getByRole("alert")).toHaveTextContent(/already in your profile/);
    expect(storedProfile().skills).toHaveLength(1);
  });

  it("does not offer Demonstrated for a new skill without evidence", () => {
    render(<ProfilePage />);
    const option = within(screen.getByLabelText("Status")).getByRole("option", {
      name: /Demonstrated/,
    });
    expect(option).toBeDisabled();
  });

  it("edits a skill's name and status", async () => {
    render(<ProfilePage />);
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
    render(<ProfilePage />);
    const user = await addSkill("Docker");
    await user.click(within(skillItem("Docker")).getByRole("button", { name: /Remove Docker/ }));
    expect(screen.queryByRole("listitem", { name: "Docker" })).not.toBeInTheDocument();
    expect(storedProfile().skills).toEqual([]);
  });

  it("downgrades to Self-reported with an explanation when the last evidence is removed", async () => {
    render(<ProfilePage />);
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
    expect(storedProfile().skills[0].status).toBe("self-reported");
  });

  it("loads existing skills from storage", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ skills: [{ id: "a", name: "SQL", status: "unknown", evidence: [] }] }),
    );
    render(<ProfilePage />);
    expect(within(skillItem("SQL")).getByText("Unknown")).toBeInTheDocument();
  });

  it("falls back to an empty profile when stored data is corrupt", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not valid json");
    render(<ProfilePage />);
    expect(screen.getByText(/No skills yet/)).toBeInTheDocument();
  });
});
