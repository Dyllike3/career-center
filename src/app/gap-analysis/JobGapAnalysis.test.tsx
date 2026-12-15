import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GapAnalysisResult, TargetJob } from "@/lib/contracts";
import { JobGapAnalysis } from "./JobGapAnalysis";

const JOB_A = "00000000-0000-4000-8000-000000000001";
const JOB_B = "00000000-0000-4000-8000-000000000002";
const jobs: TargetJob[] = [
  {
    id: JOB_A,
    title: "Frontend Engineer",
    company: "Example Corp",
    requirements: [],
    createdAt: "2026-12-13T10:00:00.000Z",
  },
  { id: JOB_B, title: "Backend Engineer", requirements: [], createdAt: "2026-12-13T09:00:00.000Z" },
];

const analysis = (over: Partial<GapAnalysisResult> = {}): GapAnalysisResult => ({
  targetJobId: JOB_A,
  generatedAt: "2026-12-13T12:00:00.000Z",
  counts: { demonstrated: 1, "self-reported": 1, "confirmed-gap": 1, unknown: 1 },
  items: [
    {
      requirementId: "r1",
      requirementName: "Docker",
      importance: "required",
      category: "unknown",
      clarification: "Do you have experience with Docker? Add it to your profile with evidence.",
    },
    {
      requirementId: "r2",
      requirementName: "React",
      importance: "required",
      category: "self-reported",
      matchedSkillId: "s2",
      clarification: "You report React but have no evidence yet.",
    },
    {
      requirementId: "r3",
      requirementName: "Kubernetes",
      importance: "preferred",
      category: "confirmed-gap",
      matchedSkillId: "s3",
    },
    {
      requirementId: "r4",
      requirementName: "TypeScript",
      importance: "required",
      category: "demonstrated",
      matchedSkillId: "s1",
    },
  ],
  ...over,
});

type Handler = (path: string) => Response | Promise<Response> | undefined;
function stubApi(handler: Handler, jobList: TargetJob[] = jobs) {
  const requests: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const path = new URL(
        typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
        "http://localhost",
      ).pathname;
      requests.push(path);
      const custom = handler(path);
      if (custom) return custom;
      if (path === "/api/jobs") return json(200, { data: jobList });
      return json(404, { error: { code: "not_found", message: "Job not found." } });
    }),
  );
  return requests;
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function choose(name: string) {
  const user = userEvent.setup();
  const select = await screen.findByLabelText("Saved job");
  await waitFor(() => expect(select).toBeEnabled());
  await user.selectOptions(select, name);
  return user;
}

describe("JobGapAnalysis (AC10)", () => {
  it("lists the saved jobs and analyzes nothing until one is chosen", async () => {
    const requests = stubApi(() => undefined);
    render(<JobGapAnalysis />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Analyze a saved job" }),
    ).toBeInTheDocument();
    const select = await screen.findByLabelText("Saved job");
    await waitFor(() => expect(within(select).getAllByRole("option")).toHaveLength(3));
    expect(requests.filter((p) => p.includes("gap-analysis"))).toEqual([]);
  });

  it("shows counts, grouped results, importance, and clarification prompts for the chosen job", async () => {
    stubApi((p) =>
      p === `/api/jobs/${JOB_A}/gap-analysis` ? json(200, { data: analysis() }) : undefined,
    );
    render(<JobGapAnalysis />);
    await choose("Frontend Engineer — Example Corp");
    const summary = await screen.findByRole("list", { name: "Job analysis summary" });
    expect(within(summary).getByText(/Unknown: 1/)).toBeInTheDocument();
    expect(within(summary).getByText(/Confirmed gap: 1/)).toBeInTheDocument();

    const unknown = screen.getByRole("region", { name: "Job requirements: Unknown" });
    expect(within(unknown).getByText("Docker")).toBeInTheDocument();
    expect(within(unknown).getByText(/required/i)).toBeInTheDocument();
    expect(within(unknown).getByText(/Do you have experience with Docker/)).toBeInTheDocument();
    expect(within(unknown).getByRole("link", { name: /Update your profile/ })).toHaveAttribute(
      "href",
      "/profile",
    );

    const demonstrated = screen.getByRole("region", { name: "Job requirements: Demonstrated" });
    expect(within(demonstrated).getByText("TypeScript")).toBeInTheDocument();
    expect(within(demonstrated).queryByRole("link")).not.toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Job requirements: Confirmed gap" }),
    ).toHaveTextContent("Kubernetes");
  });

  it("explains that Unknown is not a gap", async () => {
    stubApi((p) =>
      p === `/api/jobs/${JOB_A}/gap-analysis` ? json(200, { data: analysis() }) : undefined,
    );
    render(<JobGapAnalysis />);
    await choose("Frontend Engineer — Example Corp");
    expect(await screen.findByText(/not enough information, not a gap/i)).toBeInTheDocument();
  });

  it("says so when the job has no saved requirements, and points to the Job Center", async () => {
    stubApi((p) =>
      p === `/api/jobs/${JOB_A}/gap-analysis`
        ? json(200, {
            data: analysis({
              items: [],
              counts: { demonstrated: 0, "self-reported": 0, "confirmed-gap": 0, unknown: 0 },
            }),
          })
        : undefined,
    );
    render(<JobGapAnalysis />);
    await choose("Frontend Engineer — Example Corp");
    expect(await screen.findByText(/no saved requirements yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Job Center/ })).toHaveAttribute("href", "/jobs");
  });

  it("shows an empty state with a link when there are no saved jobs", async () => {
    stubApi(() => undefined, []);
    render(<JobGapAnalysis />);
    expect(await screen.findByText(/no saved jobs yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Job Center/ })).toHaveAttribute("href", "/jobs");
    expect(screen.queryByLabelText("Saved job")).not.toBeInTheDocument();
  });

  it.each([
    [401, /session has expired/i],
    [404, /no longer exists/i],
    [500, /could not analyze this job/i],
  ] as const)(
    "shows a plain message for a %s from the analysis (not an alert)",
    async (status, message) => {
      stubApi((p) =>
        p === `/api/jobs/${JOB_A}/gap-analysis`
          ? json(status, { error: { code: "x", message: "Nope." } })
          : undefined,
      );
      render(<JobGapAnalysis />);
      await choose("Frontend Engineer — Example Corp");
      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByRole("list", { name: "Job analysis summary" })).not.toBeInTheDocument();
    },
  );

  it("shows a plain message and a retry when the job list cannot be loaded", async () => {
    let fail = true;
    stubApi((p) =>
      p === "/api/jobs" && fail
        ? json(500, { error: { code: "internal", message: "x" } })
        : undefined,
    );
    render(<JobGapAnalysis />);
    expect(await screen.findByText(/could not load your saved jobs/i)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fail = false;
    await userEvent.setup().click(screen.getByRole("button", { name: "Retry loading jobs" }));
    expect(await screen.findByLabelText("Saved job")).toBeInTheDocument();
  });

  it("keeps the latest choice when an earlier analysis arrives late", async () => {
    let releaseA!: () => void;
    const gateA = new Promise<void>((r) => (releaseA = r));
    stubApi((p) => {
      if (p === `/api/jobs/${JOB_A}/gap-analysis`) {
        return gateA.then(() => json(200, { data: analysis({ targetJobId: JOB_A }) }));
      }
      if (p === `/api/jobs/${JOB_B}/gap-analysis`) {
        return json(200, {
          data: analysis({
            targetJobId: JOB_B,
            counts: { demonstrated: 0, "self-reported": 0, "confirmed-gap": 0, unknown: 1 },
            items: [
              {
                requirementId: "x",
                requirementName: "Rust",
                importance: "required",
                category: "unknown",
                clarification: "Do you have experience with Rust?",
              },
            ],
          }),
        });
      }
      return undefined;
    });
    render(<JobGapAnalysis />);
    const user = await choose("Frontend Engineer — Example Corp");
    await user.selectOptions(screen.getByLabelText("Saved job"), "Backend Engineer");
    await screen.findByText("Rust");
    releaseA();
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.getByText("Rust")).toBeInTheDocument();
    expect(screen.queryByText("Docker")).not.toBeInTheDocument();
  });
});

describe("review regression cases", () => {
  it("clears loading when the selection is cleared during a request", async () => {
    let release!: (r: Response) => void;
    stubApi((p) =>
      p.includes("gap-analysis")
        ? new Promise<Response>((r) => {
            release = r;
          })
        : undefined,
    );
    render(<JobGapAnalysis />);
    const user = await choose("Frontend Engineer — Example Corp");
    expect(screen.getByText("Analyzing…")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Saved job"), "");
    expect(screen.queryByText("Analyzing…")).not.toBeInTheDocument();
    await act(async () => release(json(200, { data: analysis() })));
    expect(screen.queryByText("Docker")).not.toBeInTheDocument();
  });

  it("ignores the first A response after A → B → A", async () => {
    const pending: ((r: Response) => void)[] = [];
    stubApi((p) =>
      p.includes("gap-analysis")
        ? new Promise<Response>((r) => {
            pending.push(r);
          })
        : undefined,
    );
    render(<JobGapAnalysis />);
    const user = await choose("Frontend Engineer — Example Corp");
    await user.selectOptions(screen.getByLabelText("Saved job"), JOB_B);
    await user.selectOptions(screen.getByLabelText("Saved job"), JOB_A);
    await act(async () => pending[0](json(500, {})));
    expect(screen.getByText("Analyzing…")).toBeInTheDocument();
    expect(screen.queryByText(/Could not analyze/)).not.toBeInTheDocument();
    await act(async () => pending[2](json(200, { data: analysis() })));
    expect(screen.getByText("Docker")).toBeInTheDocument();
    await act(async () => pending[1](json(500, {})));
    expect(screen.getByText("Docker")).toBeInTheDocument();
  });

  it.each([{}, null, { items: [], counts: {} }])(
    "rejects malformed successful analysis %j",
    async (data) => {
      stubApi((p) => (p.includes("gap-analysis") ? json(200, { data }) : undefined));
      render(<JobGapAnalysis />);
      await choose("Frontend Engineer — Example Corp");
      expect(await screen.findByText(/Could not analyze this job/)).toBeInTheDocument();
    },
  );

  it("rejects a malformed successful job list", async () => {
    stubApi((p) => (p === "/api/jobs" ? json(200, { data: [{ id: JOB_A }] }) : undefined));
    render(<JobGapAnalysis />);
    expect(await screen.findByText(/Could not load your saved jobs/)).toBeInTheDocument();
  });
});
