import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ResumeImportPage from "./page";

type Call = { url: string; body: unknown };

let calls: Call[];
let extractResponse: { status: number; body: unknown };

const proposals = {
  skills: [
    { name: "TypeScript", suggestedStatus: "demonstrated", evidenceQuote: "Built a TypeScript dashboard.", alreadyInProfile: false },
    { name: "Python", suggestedStatus: "self-reported", alreadyInProfile: false },
    { name: "SQL", suggestedStatus: "self-reported", alreadyInProfile: true },
  ],
  rejected: [{ name: "Kubernetes", reason: "Only you can confirm a gap." }],
};

beforeEach(() => {
  calls = [];
  extractResponse = { status: 200, body: { data: proposals } };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, body });
      const json = (status: number, b: unknown) =>
        new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
      if (url.endsWith("/extract")) return json(extractResponse.status, extractResponse.body);
      if (url.endsWith("/accept")) {
        const names = body.skills.map((s: { name: string }) => s.name);
        return json(200, { data: { profile: { skills: [] }, added: names, skipped: [] } });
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
    expect(await screen.findByRole("group", { name: "Proposed skill: TypeScript" })).toBeInTheDocument();
    expect(within(row("TypeScript")).getByLabelText("Evidence")).toHaveValue("Built a TypeScript dashboard.");
    expect(within(row("SQL")).getByText(/Already in your profile/)).toBeInTheDocument();
    expect(within(row("SQL")).getByRole("checkbox")).not.toBeChecked();
    expect(within(row("Python")).getByRole("checkbox")).toBeChecked();
    expect(screen.getByText(/Kubernetes/)).toBeInTheDocument();
    expect(calls.filter((c) => c.url.endsWith("/accept"))).toHaveLength(0);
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
    await user.click(within(row("TypeScript")).getByRole("checkbox"));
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
    await user.clear(within(row("TypeScript")).getByLabelText("Evidence"));
    await user.click(screen.getByRole("button", { name: "Add selected skills to profile" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/TypeScript.*evidence/);
    expect(calls.some((c) => c.url.endsWith("/accept"))).toBe(false);
  });

  it("keeps the pasted text and explains when extraction fails", async () => {
    extractResponse = { status: 503, body: { error: { code: "ai_unavailable", message: "The AI service is unavailable." } } };
    await extract("My resume");
    expect(await screen.findByRole("alert")).toHaveTextContent(/unavailable/i);
    expect(screen.getByLabelText("Resume text")).toHaveValue("My resume");
  });
});
