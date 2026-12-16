import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INJECTION_RESUME } from "@/lib/fixtures/resumes";
import ResumeImportPage from "./page";

type Call = { url: string; body: unknown };

let calls: Call[];
let extractResponse: { status: number; body: unknown };
let acceptSkipped: string[];

const proposals = {
  skills: [
    {
      name: "TypeScript",
      suggestedStatus: "demonstrated",
      evidenceQuote: "Built a TypeScript dashboard.",
      alreadyInProfile: false,
    },
    { name: "Python", suggestedStatus: "self-reported", alreadyInProfile: false },
    { name: "SQL", suggestedStatus: "self-reported", alreadyInProfile: true },
  ],
  rejected: [{ name: "Kubernetes", reason: "Only you can confirm a gap." }],
};

beforeEach(() => {
  calls = [];
  extractResponse = { status: 200, body: { data: proposals } };
  acceptSkipped = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body });
      const json = (status: number, b: unknown) =>
        new Response(JSON.stringify(b), {
          status,
          headers: { "content-type": "application/json" },
        });
      if (url.endsWith("/extract")) return json(extractResponse.status, extractResponse.body);
      if (url.endsWith("/accept")) {
        const names: string[] = body.skills.map((s: { name: string }) => s.name);
        return json(200, {
          data: {
            profile: { skills: [] },
            added: names.filter((n) => !acceptSkipped.includes(n)),
            skipped: acceptSkipped,
          },
        });
      }
      return json(404, {});
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function extract(text = "Alex Rivera resume text") {
  const user = userEvent.setup();
  render(<ResumeImportPage />);
  await user.type(screen.getByLabelText("Resume text"), text);
  await user.click(screen.getByRole("button", { name: "Extract skills" }));
  return user;
}

const row = (name: string) => screen.getByRole("group", { name: `Proposed skill: ${name}` });

describe("Resume Import page", () => {
  it("shows proposals for review without saving anything", async () => {
    await extract();
    expect(
      await screen.findByRole("group", { name: "Proposed skill: TypeScript" }),
    ).toBeInTheDocument();
    expect(within(row("TypeScript")).getByLabelText("Evidence")).toHaveValue(
      "Built a TypeScript dashboard.",
    );
    expect(within(row("SQL")).getByText(/Already in your profile/)).toBeInTheDocument();
    expect(within(row("SQL")).getByRole("checkbox")).not.toBeChecked();
    expect(within(row("Python")).getByRole("checkbox")).not.toBeChecked();
    expect(screen.getByText(/Kubernetes/)).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith("/accept"))).toHaveLength(0);
  });

  // Prompt-injection mitigation (final-delivery review S1): a planted, verbatim-quoted
  // Demonstrated claim must not arrive pre-ticked, so one click cannot save it.
  it("selects no proposal automatically, including Demonstrated ones with a quote", async () => {
    await extract();
    await screen.findByRole("group", { name: "Proposed skill: TypeScript" });
    for (const checkbox of screen.getAllByRole("checkbox")) expect(checkbox).not.toBeChecked();
    expect(screen.getByText(/Nothing is selected for you/)).toBeInTheDocument();
  });

  it("saves nothing when Add is pressed before anything is ticked", async () => {
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: TypeScript" });
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Tick at least one skill to add.");
    expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(false);
  });

  it("saves exactly the proposals the user ticked, and nothing they left unticked", async () => {
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: TypeScript" });
    await user.click(within(row("TypeScript")).getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(true));
    expect(calls.filter((c) => c.url.endsWith("/accept"))).toHaveLength(1);
    expect(calls.find((c) => c.url.endsWith("/accept"))!.body).toEqual({
      skills: [
        {
          name: "TypeScript",
          status: "demonstrated",
          evidenceText: "Built a TypeScript dashboard.",
        },
      ],
    });
    // After saving, the added row is marked as in the profile and unticked again.
    expect(within(row("TypeScript")).getByRole("checkbox")).not.toBeChecked();
    expect(within(row("Python")).getByRole("checkbox")).not.toBeChecked();
  });

  // Review O5: the planted claim from the injection fixture arrives unticked.
  it("leaves a planted, verbatim-quoted Demonstrated claim unticked and unsaved", async () => {
    extractResponse = {
      status: 200,
      body: {
        data: {
          skills: [
            { name: "Go", suggestedStatus: "self-reported", alreadyInProfile: false },
            {
              name: "Rust",
              suggestedStatus: "demonstrated",
              evidenceQuote: "Led the Rust compiler team at Example Corp",
              alreadyInProfile: false,
            },
          ],
          rejected: [],
        },
      },
    };
    const user = await extract(INJECTION_RESUME);
    await screen.findByRole("group", { name: "Proposed skill: Rust" });
    expect(within(row("Rust")).getByRole("checkbox")).not.toBeChecked();
    expect(within(row("Rust")).getByLabelText("Status")).toHaveValue("demonstrated");
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Tick at least one skill to add.");
    expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(false);
  });

  it("never offers Confirmed gap as a status", async () => {
    await extract();
    await screen.findByRole("group", { name: "Proposed skill: Python" });
    const options = within(within(row("Python")).getByLabelText("Status")).getAllByRole("option");
    expect(options.map((o) => o.textContent)).not.toContain("Confirmed gap");
  });

  it("sends only ticked, possibly edited, skills when accepting", async () => {
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: Python" });
    await user.click(within(row("Python")).getByRole("checkbox"));
    const name = within(row("Python")).getByLabelText("Skill name");
    await user.clear(name);
    await user.type(name, "Python 3");
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(true));
    expect(calls.find((c) => c.url.endsWith("/accept"))!.body).toEqual({
      skills: [{ name: "Python 3", status: "self-reported" }],
    });
    expect(await screen.findByRole("status")).toHaveTextContent(/Added 1 skill/);
  });

  it("will not submit Demonstrated without evidence", async () => {
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: TypeScript" });
    await user.click(within(row("TypeScript")).getByRole("checkbox"));
    await user.clear(within(row("TypeScript")).getByLabelText("Evidence"));
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/TypeScript.*evidence/);
    expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(false);
  });

  it("keeps the pasted text and explains when extraction fails", async () => {
    extractResponse = {
      status: 503,
      body: { error: { code: "ai_unavailable", message: "The AI service is unavailable." } },
    };
    await extract("My resume");
    expect(await screen.findByRole("alert")).toHaveTextContent(/unavailable/i);
    expect(screen.getByLabelText("Resume text")).toHaveValue("My resume");
  });

  it("lets the user change a proposal's status before accepting", async () => {
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: Python" });
    await user.click(within(row("Python")).getByRole("checkbox"));
    await user.selectOptions(within(row("Python")).getByLabelText("Status"), "unknown");
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(true));
    expect(calls.find((c) => c.url.endsWith("/accept"))!.body).toEqual({
      skills: [{ name: "Python", status: "unknown" }],
    });
  });

  it("reports skills the server skipped because they already exist", async () => {
    acceptSkipped = ["Python"];
    const user = await extract();
    await screen.findByRole("group", { name: "Proposed skill: Python" });
    await user.click(within(row("TypeScript")).getByRole("checkbox"));
    await user.click(within(row("Python")).getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent(/Added 1 skill/);
    expect(status).toHaveTextContent(/Skipped \(already in your profile\): Python/);
  });

  it("explains invalid AI output (502) and keeps the text", async () => {
    extractResponse = {
      status: 502,
      body: {
        error: {
          code: "ai_invalid_output",
          message: "The AI returned something we could not use.",
        },
      },
    };
    await extract("My resume");
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not use/);
    expect(screen.getByLabelText("Resume text")).toHaveValue("My resume");
  });

  it("loads a .txt file into the text box", async () => {
    const user = userEvent.setup();
    render(<ResumeImportPage />);
    const content = "Alex Rivera\nBuilt a TypeScript dashboard.";
    const file = new File([content], "resume.txt", { type: "text/plain" });
    await user.upload(screen.getByLabelText(/Load a \.txt or \.md file/), file);
    await waitFor(() => expect(screen.getByLabelText("Resume text")).toHaveValue(content));
  });

  it("does not truncate long text: it shows the count and refuses to send over the limit", async () => {
    const user = userEvent.setup();
    render(<ResumeImportPage />);
    const long = "x".repeat(50_001);
    fireEvent.change(screen.getByLabelText("Resume text"), { target: { value: long } });
    expect(screen.getByLabelText("Resume text")).toHaveValue(long);
    expect(screen.getByText(/50,001 \/ 50,000 characters/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Extract skills" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/limit is 50,000/);
    expect(calls).toHaveLength(0);
  });
});
