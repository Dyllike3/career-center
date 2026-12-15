import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

  it("has a main landmark (A11Y-3)", async () => {
    await renderPage();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });

  it("adds a skill and persists it", async () => {
    await renderPage();
    await addSkill("TypeScript", "self-reported");
    const item = skillItem("TypeScript");
    expect(within(item).getByText("Self-reported")).toBeInTheDocument();
    await waitFor(() =>
      expect(storedProfile().skills).toMatchObject([
        { name: "TypeScript", status: "self-reported" },
      ]),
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

  it("removes a skill after the user confirms (PROF-2)", async () => {
    const confirm = vi.fn(() => true);
    vi.stubGlobal("confirm", confirm);
    await renderPage();
    const user = await addSkill("Docker");
    await user.click(within(skillItem("Docker")).getByRole("button", { name: /Remove Docker/ }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('"Docker"'));
    expect(screen.queryByRole("listitem", { name: "Docker" })).not.toBeInTheDocument();
    await waitFor(() => expect(storedProfile().skills).toEqual([]));
  });

  it("keeps the skill and its evidence when the user cancels removal (PROF-2)", async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    await renderPage();
    const user = await addSkill("Docker");
    const item = skillItem("Docker");
    await user.type(
      within(item).getByLabelText("Evidence description"),
      "Containerized a side project",
    );
    await user.click(within(item).getByRole("button", { name: "Add evidence" }));
    await waitFor(() => expect(storedProfile().skills[0].evidence).toHaveLength(1));

    await user.click(within(skillItem("Docker")).getByRole("button", { name: /Remove Docker/ }));
    expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/1 evidence item/));
    expect(skillItem("Docker")).toBeInTheDocument();
    expect(storedProfile().skills).toHaveLength(1);
    expect(storedProfile().skills[0].evidence).toHaveLength(1);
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
      skills: [
        {
          id: "11111111-1111-4111-8111-111111111111",
          name: "SQL",
          status: "unknown",
          evidence: [],
        },
      ],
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
    await waitFor(() =>
      expect(storedProfile().skills.map((s) => s.name)).toEqual(["TypeScript", "Docker"]),
    );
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
  // PROF-1 (live QA 2026-12-14): an invalid link used to be accepted on screen,
  // then rejected by the server on every later save, and lost on reload.
  it("rejects an invalid evidence link inline, saves nothing, and later edits still save", async () => {
    await renderPage();
    const user = await addSkill("TypeScript");
    await waitFor(() => expect(api.saves()).toBe(1));
    const item = skillItem("TypeScript");
    await user.type(within(item).getByLabelText("Evidence description"), "Repo");
    await user.type(within(item).getByLabelText("Link (optional)"), "javascript:alert(1)");
    await user.click(within(item).getByRole("button", { name: "Add evidence" }));

    expect(within(item).getByRole("alert")).toHaveTextContent(
      "Link must start with http:// or https://.",
    );
    expect(within(item).getByLabelText("Link (optional)")).toHaveValue("javascript:alert(1)");
    expect(within(item).getByLabelText("Link (optional)")).toHaveAttribute("aria-invalid", "true");
    expect(within(item).getByText("No evidence yet.")).toBeInTheDocument();
    expect(api.saves()).toBe(1);

    await addSkill("Docker");
    await waitFor(() =>
      expect(storedProfile().skills.map((s) => s.name)).toEqual(["TypeScript", "Docker"]),
    );
    expect(screen.queryByText(/not saved/)).not.toBeInTheDocument();
  });

  it("names the skill and the problem when the server rejects a save", async () => {
    await renderPage();
    api.rejectNextSave({ "skills.0.name": "Skill name must be at most 100 characters." });
    await addSkill("Docker");
    const banner = await screen.findByText(/not saved/);
    expect(banner).toHaveTextContent("Docker: Skill name must be at most 100 characters.");
  });

  // Partner B's live finding on PR #34: following an internal link discarded an
  // unsubmitted skill edit without any warning (Next.js client navigation does not
  // fire beforeunload).
  describe("leaving with an unsaved skill edit", () => {
    // The page lives at /profile; links to "/" and "/jobs" leave it.
    beforeEach(() => window.history.pushState({}, "", "/profile"));
    afterEach(() => window.history.pushState({}, "", "/"));

    /** Click an internal link; returns true when the navigation was allowed. */
    function follow(link: HTMLElement) {
      return fireEvent.click(link, { button: 0 });
    }
    const homeLink = () => screen.getByRole("link", { name: /Career Center/ });

    async function startEditing(newName: string) {
      const user = await addSkill("Typescript");
      await waitFor(() =>
        expect(storedProfile().skills.map((s) => s.name)).toContain("Typescript"),
      );
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: /Edit/ }));
      const field = within(skillItem("Typescript")).getByLabelText("Skill name");
      await user.clear(field);
      await user.type(field, newName);
      return { user, field };
    }

    it("asks before following an internal link, and Cancel keeps the draft", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      const { field } = await startEditing("TypeScript 5");

      expect(follow(homeLink())).toBe(false);
      expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/not saved/));
      expect(field).toHaveValue("TypeScript 5");
      expect(storedProfile().skills.map((s) => s.name)).toEqual(["Typescript"]);
    });

    it("lets the user leave after confirming", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => true),
      );
      await renderPage();
      await startEditing("TypeScript 5");
      expect(follow(homeLink())).toBe(true);
    });

    it("also guards links outside the page, such as the main navigation", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      await startEditing("TypeScript 5");
      const nav = document.createElement("a");
      nav.href = "/jobs";
      nav.textContent = "Job Center";
      document.body.appendChild(nav);
      try {
        expect(follow(nav)).toBe(false);
        expect(confirm).toHaveBeenCalledTimes(1);
      } finally {
        nav.remove();
      }
    });

    it("warns on reload or tab close while the edit is unsubmitted", async () => {
      await renderPage();
      await startEditing("TypeScript 5");
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it("does not ask when nothing was changed, or after Cancel or a successful Save", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      const user = await addSkill("Typescript");
      await waitFor(() => expect(api.saves()).toBe(1));
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: /Edit/ }));
      expect(follow(homeLink())).toBe(true);

      const field = within(skillItem("Typescript")).getByLabelText("Skill name");
      await user.type(field, "!");
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: "Cancel" }));
      expect(follow(homeLink())).toBe(true);

      await user.click(within(skillItem("Typescript")).getByRole("button", { name: /Edit/ }));
      await user.type(within(skillItem("Typescript")).getByLabelText("Skill name"), "!");
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: "Save" }));
      await waitFor(() =>
        expect(storedProfile().skills.map((s) => s.name)).toEqual(["Typescript!"]),
      );
      expect(follow(homeLink())).toBe(true);
      expect(confirm).not.toHaveBeenCalled();
    });

    it("keeps the draft open and guarded when Save is refused by validation", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      await addSkill("Docker");
      const { user, field } = await startEditing("docker");
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: "Save" }));
      expect(within(skillItem("Typescript")).getByRole("alert")).toHaveTextContent(/already/);
      expect(field).toHaveValue("docker");
      expect(follow(homeLink())).toBe(false);
    });

    it("asks before internal navigation when a submitted edit failed to save", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      const { user } = await startEditing("TypeScript 5");
      api.failNextSave();
      await user.click(within(skillItem("Typescript")).getByRole("button", { name: "Save" }));
      expect(await screen.findByText(/not saved/)).toBeInTheDocument();
      expect(skillItem("TypeScript 5")).toBeInTheDocument();

      expect(follow(homeLink())).toBe(false);
      expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/not saved/));
    });

    it("also asks when evidence is typed but not yet added", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      const user = await addSkill("Docker");
      await waitFor(() => expect(api.saves()).toBe(1));
      await user.type(
        within(skillItem("Docker")).getByLabelText("Evidence description"),
        "Containerised the demo",
      );
      expect(follow(homeLink())).toBe(false);
      expect(within(skillItem("Docker")).getByLabelText("Evidence description")).toHaveValue(
        "Containerised the demo",
      );
    });

    it("also asks when a new skill name is typed but not yet added", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      await userEvent.setup().type(screen.getByLabelText("Skill name"), "Rust");
      expect(follow(homeLink())).toBe(false);
      expect(screen.getByLabelText("Skill name")).toHaveValue("Rust");
    });

    it("does not ask for a link to the page the user is already on (review L4)", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      const self = document.createElement("a");
      self.href = "/profile";
      self.textContent = "Profile";
      try {
        await renderPage();
        await startEditing("TypeScript 5");
        document.body.appendChild(self);
        expect(follow(self)).toBe(true);
        expect(confirm).not.toHaveBeenCalled();
      } finally {
        self.remove();
      }
    });

    it("lets a link with an unparseable address through without an error (review O4)", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      const errors: unknown[] = [];
      const onError = (event: ErrorEvent) => {
        errors.push(event.error);
        event.preventDefault();
      };
      window.addEventListener("error", onError);
      const broken = document.createElement("a");
      broken.setAttribute("href", "http://[broken");
      try {
        await renderPage();
        await startEditing("TypeScript 5");
        document.body.appendChild(broken);
        expect(follow(broken)).toBe(true);
        expect(errors).toEqual([]);
      } finally {
        broken.remove();
        window.removeEventListener("error", onError);
      }
    });

    // Review E1: Next.js's Link handler runs after the guard only because the guard
    // listens in the capture phase; a listener on the link itself sees the result.
    it("cancels the click before handlers on the link itself run", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => false),
      );
      await renderPage();
      await startEditing("TypeScript 5");
      const seen: boolean[] = [];
      const link = homeLink();
      const record = (event: Event) => seen.push(event.defaultPrevented);
      link.addEventListener("click", record);
      try {
        follow(link);
      } finally {
        link.removeEventListener("click", record);
      }
      expect(seen).toEqual([true]);
    });

    it("asks when only the status of an open edit was changed (review E2)", async () => {
      vi.stubGlobal(
        "confirm",
        vi.fn(() => false),
      );
      await renderPage();
      const user = await addSkill("Docker");
      await waitFor(() => expect(api.saves()).toBe(1));
      await user.click(within(skillItem("Docker")).getByRole("button", { name: /Edit/ }));
      await user.selectOptions(
        within(skillItem("Docker")).getByLabelText("Status"),
        "self-reported",
      );
      expect(follow(homeLink())).toBe(false);
    });

    it("lets an internal link through while a save is still in flight (review E3)", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      const release = api.holdNextSave();
      await addSkill("Docker");
      await waitFor(() => expect(api.saves()).toBe(1));
      // The request continues after client navigation, so nothing is lost by leaving.
      expect(follow(homeLink())).toBe(true);
      expect(confirm).not.toHaveBeenCalled();
      // A reload or tab close could abort it, so that still warns.
      const unload = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(unload);
      expect(unload.defaultPrevented).toBe(true);
      release();
      await waitFor(() => expect(storedProfile().skills.map((s) => s.name)).toEqual(["Docker"]));
    });

    it("does not intercept links opened in a new tab or with a modifier key", async () => {
      const confirm = vi.fn(() => false);
      vi.stubGlobal("confirm", confirm);
      await renderPage();
      await startEditing("TypeScript 5");
      expect(fireEvent.click(homeLink(), { button: 0, ctrlKey: true })).toBe(true);
      expect(confirm).not.toHaveBeenCalled();
    });
  });

  it("warns before leaving the page only while changes are unsaved", async () => {
    await renderPage();
    const leave = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(leave()).toBe(false);

    api.failNextSave();
    const user = await addSkill("Docker");
    await screen.findByText(/not saved/);
    expect(leave()).toBe(true);

    await user.click(screen.getByRole("button", { name: "Retry saving" }));
    await waitFor(() => expect(screen.queryByText(/not saved/)).not.toBeInTheDocument());
    expect(leave()).toBe(false);
  });
});
