import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { parseTargetRole, TARGET_ROLE_STORAGE_KEY } from "@/lib/gapAnalysis";
import { STORAGE_KEY } from "@/lib/profile";
import GapAnalysisPage from "./page";

function seedProfile() {
  window.localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      skills: [
        { id: "1", name: "TypeScript", status: "demonstrated", evidence: [{ id: "e", text: "Built Career Center" }] },
        { id: "2", name: "React", status: "self-reported", evidence: [] },
        { id: "3", name: "Kubernetes", status: "confirmed-gap", evidence: [] },
      ],
    }),
  );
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
  });

  it("classifies requirements against the stored Career Profile", async () => {
    seedProfile();
    render(<GapAnalysisPage />);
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
    render(<GapAnalysisPage />);
    await addRequirements("TypeScript", "Kubernetes");
    expect(screen.getByText(/Your Career Profile is empty/)).toBeInTheDocument();
    expect(within(region("Unknown")).getByText("TypeScript")).toBeInTheDocument();
    expect(within(region("Unknown")).getByText("Kubernetes")).toBeInTheDocument();
    expect(within(region("Confirmed gap")).getByText("None")).toBeInTheDocument();
  });

  it("flags blank and duplicate requirements", async () => {
    render(<GapAnalysisPage />);
    await addRequirements("Docker", "   ");
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a required skill.");
    await addRequirements(" docker ");
    expect(screen.getByRole("alert")).toHaveTextContent(/already a requirement/);
    expect(parseTargetRole(window.localStorage.getItem(TARGET_ROLE_STORAGE_KEY)).requirements).toHaveLength(1);
  });

  it("persists the role name and removes requirements", async () => {
    render(<GapAnalysisPage />);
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

  it("loads a stored role and tolerates corrupt stored data", () => {
    window.localStorage.setItem(
      TARGET_ROLE_STORAGE_KEY,
      JSON.stringify({ name: "Data Engineer", requirements: [{ id: "r", name: "SQL" }] }),
    );
    window.localStorage.setItem(STORAGE_KEY, "{corrupt");
    render(<GapAnalysisPage />);
    expect(screen.getByLabelText("Role name")).toHaveValue("Data Engineer");
    expect(within(region("Unknown")).getByText("SQL")).toBeInTheDocument();
    expect(screen.getByText(/Your Career Profile is empty/)).toBeInTheDocument();
  });
});
