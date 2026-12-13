import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseTargetRole, TARGET_ROLE_STORAGE_KEY } from "@/lib/gapAnalysis";
import { installProfileApi } from "@/test/profileApi";
import GapAnalysisPage from "./page";

function seedProfile() {
  installProfileApi({
    skills: [
      { id: "1", name: "TypeScript", status: "demonstrated", evidence: [{ id: "e", text: "Built Career Center" }] },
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
    expect(within(summary).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Demonstrated 1",
      "Self-reported 1",
      "Confirmed gap 1",
      "Unknown 1",
    ]);

    const clarify = region("Needs clarification");
    expect(
      within(clarify).getByText("Do you have experience with Docker? Add it to your profile with evidence."),
    ).toBeInTheDocument();
    expect(within(clarify).getByText(/You report React but have no evidence yet/)).toBeInTheDocument();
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
    expect(parseTargetRole(window.localStorage.getItem(TARGET_ROLE_STORAGE_KEY)).requirements).toHaveLength(1);
  });

  it("persists the role name and removes requirements", async () => {
    await renderPage();
    const user = await addRequirements("Docker", "Linux");
    await user.type(screen.getByLabelText("Role name"), "SRE");
    await user.click(screen.getByRole("button", { name: "Remove requirement Docker" }));

    const list = screen.getByRole("list", { name: "Requirements" });
    expect(within(list).queryByText("Docker")).not.toBeInTheDocument();
    expect(parseTargetRole(window.localStorage.getItem(TARGET_ROLE_STORAGE_KEY))).toMatchObject({
      name: "SRE",
      requirements: [{ name: "Linux" }],
    });
  });

  it("loads a stored role and explains when the profile cannot be loaded", async () => {
    window.localStorage.setItem(
      TARGET_ROLE_STORAGE_KEY,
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
