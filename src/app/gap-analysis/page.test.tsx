import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  LEGACY_TARGET_ROLE_STORAGE_KEY,
  parseTargetRole,
  targetRoleStorageKey,
} from "@/lib/gapAnalysis";
import { installProfileApi, TEST_USER } from "@/test/profileApi";
import GapAnalysisPage from "./page";

function seedProfile() {
  installProfileApi({
    skills: [
      {
        id: "1",
        name: "TypeScript",
        status: "demonstrated",
        evidence: [{ id: "e", text: "Built Career Center" }],
      },
      { id: "2", name: "React", status: "self-reported", evidence: [] },
      { id: "3", name: "Kubernetes", status: "confirmed-gap", evidence: [] },
    ],
  });
}

/** Render and wait until the profile (API) and target role (storage) are loaded. */
async function renderPage() {
  render(<GapAnalysisPage />);
  await waitFor(() => expect(screen.getByLabelText("Required skill")).toBeEnabled());
}

async function addRequirements(...names: string[]) {
  const user = userEvent.setup();
  for (const name of names) {
    await user.clear(screen.getByLabelText("Required skill"));
    if (name) await user.type(screen.getByLabelText("Required skill"), name);
    await user.click(screen.getByRole("button", { name: "Add requirement" }));
  }
  return user;
}

const region = (name: string) => screen.getByRole("region", { name });

describe("Gap Analysis page", () => {
  beforeEach(() => {
    window.localStorage.clear();
    installProfileApi();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("has a main landmark (A11Y-3)", async () => {
    render(<GapAnalysisPage />);
    expect(await screen.findByRole("main")).toBeInTheDocument();
  });

  it("classifies requirements against the stored Career Profile", async () => {
    seedProfile();
    await renderPage();
    await addRequirements("TypeScript", "react", "Kubernetes", "Docker");

    expect(within(region("Demonstrated")).getByText("TypeScript")).toBeInTheDocument();
    expect(within(region("Self-reported")).getByText("react")).toBeInTheDocument();
    expect(within(region("Confirmed gap")).getByText("Kubernetes")).toBeInTheDocument();
    expect(within(region("Unknown")).getByText("Docker")).toBeInTheDocument();
    expect(within(region("Confirmed gap")).queryByText("Docker")).not.toBeInTheDocument();

    const summary = screen.getByRole("list", { name: "Summary" });
    expect(
      within(summary)
        .getAllByRole("listitem")
        .map((li) => li.textContent),
    ).toEqual(["Demonstrated 1", "Self-reported 1", "Confirmed gap 1", "Unknown 1"]);

    const clarify = region("Needs clarification");
    expect(
      within(clarify).getByText(
        "Do you have experience with Docker? Add it to your profile with evidence.",
      ),
    ).toBeInTheDocument();
    expect(
      within(clarify).getByText(/You report React but have no evidence yet/),
    ).toBeInTheDocument();
    expect(within(clarify).queryByText(/Kubernetes/)).not.toBeInTheDocument();
  });

  it("explains an empty profile and treats every requirement as Unknown", async () => {
    await renderPage();
    await addRequirements("TypeScript", "Kubernetes");
    expect(screen.getByText(/Your Career Profile is empty/)).toBeInTheDocument();
    expect(within(region("Unknown")).getByText("TypeScript")).toBeInTheDocument();
    expect(within(region("Unknown")).getByText("Kubernetes")).toBeInTheDocument();
    expect(within(region("Confirmed gap")).getByText("None")).toBeInTheDocument();
  });

  it("flags blank and duplicate requirements", async () => {
    await renderPage();
    await addRequirements("Docker", "   ");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a required skill.");
    await addRequirements(" docker ");
    expect(screen.getByRole("alert")).toHaveTextContent(/already a requirement/);
    expect(
      parseTargetRole(window.localStorage.getItem(targetRoleStorageKey(TEST_USER.id))).requirements,
    ).toHaveLength(1);
  });

  it("persists the role name and removes requirements", async () => {
    await renderPage();
    const user = await addRequirements("Docker", "Linux");
    await user.type(screen.getByLabelText("Role name"), "SRE");
    await user.click(screen.getByRole("button", { name: "Remove requirement Docker" }));

    const list = screen.getByRole("list", { name: "Requirements" });
    expect(within(list).queryByText("Docker")).not.toBeInTheDocument();
    expect(
      parseTargetRole(window.localStorage.getItem(targetRoleStorageKey(TEST_USER.id))),
    ).toMatchObject({
      name: "SRE",
      requirements: [{ name: "Linux" }],
    });
  });

  it("loads a stored role and explains when the profile cannot be loaded", async () => {
    window.localStorage.setItem(
      targetRoleStorageKey(TEST_USER.id),
      JSON.stringify({ name: "Data Engineer", requirements: [{ id: "r", name: "SQL" }] }),
    );
    installProfileApi({ skills: [] }, { failLoad: true });
    render(<GapAnalysisPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/Could not load your profile/);
    expect(screen.getByLabelText("Role name")).toHaveValue("Data Engineer");
    // No analysis is shown from a profile we could not load: nothing becomes a gap.
    expect(screen.queryByRole("region", { name: "Confirmed gap" })).not.toBeInTheDocument();
  });
});

// PRIV-1 (live QA 2026-12-14): the target role was kept under one shared
// localStorage key, so the next account in the same browser saw it.
describe("Gap Analysis target role is per account (PRIV-1)", () => {
  const ALEX = TEST_USER;
  const BLAKE = { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", email: "blake@example.com" };

  beforeEach(() => window.localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  async function renderAs(user: { id: string; email: string }) {
    installProfileApi({ skills: [] }, { user });
    const view = render(<GapAnalysisPage />);
    await waitFor(() => expect(screen.getByLabelText("Required skill")).toBeEnabled());
    return view;
  }

  it("two accounts in the same browser never see each other's target role", async () => {
    let view = await renderAs(ALEX);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Role name"), "AI Engineer Intern");
    await addRequirements("Python");
    view.unmount();
    vi.unstubAllGlobals();

    view = await renderAs(BLAKE);
    expect(screen.getByLabelText("Role name")).toHaveValue("");
    expect(screen.queryByRole("list", { name: "Requirements" })).not.toBeInTheDocument();
    await addRequirements("Rust");
    view.unmount();
    vi.unstubAllGlobals();

    await renderAs(ALEX);
    expect(screen.getByLabelText("Role name")).toHaveValue("AI Engineer Intern");
    const list = screen.getByRole("list", { name: "Requirements" });
    expect(within(list).getByText("Python")).toBeInTheDocument();
    expect(within(list).queryByText("Rust")).not.toBeInTheDocument();
  });

  it("discards the old shared target role instead of showing it to whoever signs in", async () => {
    window.localStorage.setItem(
      LEGACY_TARGET_ROLE_STORAGE_KEY,
      JSON.stringify({ name: "Someone else's role", requirements: [{ id: "r", name: "SQL" }] }),
    );
    await renderAs(BLAKE);
    expect(screen.getByLabelText("Role name")).toHaveValue("");
    expect(window.localStorage.getItem(LEGACY_TARGET_ROLE_STORAGE_KEY)).toBeNull();
  });

  it("keeps the target role disabled and explains when the account cannot be loaded", async () => {
    installProfileApi({ skills: [] }, { user: null });
    render(<GapAnalysisPage />);
    expect(await screen.findByText(/Could not load your account/)).toBeInTheDocument();
    expect(screen.getByLabelText("Required skill")).toBeDisabled();
  });
});
