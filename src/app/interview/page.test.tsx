import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InterviewAnswer, InterviewQuestion } from "@/lib/contracts";
import InterviewPage from "./page";

type Call = { url: string; method: string; body: unknown };

const DOCKER_Q: InterviewQuestion = {
  id: "skill:11111111-1111-4111-8111-111111111111",
  skillName: "Docker",
  reason: "unknown",
  prompt: "Have you used Docker? If so, tell us where and what you did with it.",
};
const GO_Q: InterviewQuestion = {
  id: "skill:22222222-2222-4222-8222-222222222222",
  skillName: "Go",
  reason: "unproven",
  prompt: "Have you used Go? If so, tell us where and what you did with it.",
};

function answerFrom(
  q: InterviewQuestion,
  choice: InterviewAnswer["choice"],
  text: string,
): InterviewAnswer {
  return {
    id: `answer-${q.skillName}`,
    questionId: q.id,
    skillId: q.id.slice("skill:".length),
    skillName: q.skillName,
    question: q.prompt,
    choice,
    answer: text,
    proposedStatus: choice === "none" ? "confirmed-gap" : "self-reported",
    ...(choice === "used" ? { proposedEvidence: text } : {}),
    decision: "pending",
    createdAt: "2026-12-13T10:00:00.000Z",
  };
}

let calls: Call[];
let serverQuestions: InterviewQuestion[];
let serverPending: InterviewAnswer[];
let serverSkills: { id: string; name: string; status: string; evidence: unknown[] }[] | null;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  calls = [];
  serverQuestions = [DOCKER_Q, GO_Q];
  serverPending = [];
  serverSkills = null;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = (init?.method ?? "GET").toUpperCase();
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, method, body });
      if (url === "/api/profile" && serverSkills)
        return json(200, { data: { skills: serverSkills } });
      if (url === "/api/interview/questions")
        return json(200, { data: { questions: serverQuestions } });
      if (url === "/api/interview/answers" && method === "GET")
        return json(200, { data: { answers: serverPending } });
      if (url === "/api/interview/answers" && method === "POST") {
        const q = [DOCKER_Q, GO_Q].find((x) => x.id === body.questionId)!;
        return json(200, { data: answerFrom(q, body.choice, body.answer ?? "") });
      }
      const m = url.match(/^\/api\/interview\/answers\/([^/]+)\/decision$/);
      if (m) {
        return json(200, {
          data: {
            profile: { skills: [] },
            answer: { id: decodeURIComponent(m[1]), decision: body.decision },
          },
        });
      }
      return json(404, { error: { code: "not_found", message: "Not found." } });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const answerPosts = () =>
  calls.filter((c) => c.url === "/api/interview/answers" && c.method === "POST");

describe("Interview page", () => {
  it("shows a helpful empty state linking to Profile and Resume Import when there is nothing to ask", async () => {
    serverQuestions = [];
    render(<InterviewPage />);
    expect(await screen.findByText(/nothing to ask/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Career Profile" })).toHaveAttribute(
      "href",
      "/profile",
    );
    expect(screen.getByRole("link", { name: "Resume Import" })).toHaveAttribute(
      "href",
      "/resume-import",
    );
  });

  it("asks the first question with the four explicit choices", async () => {
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    expect(within(current).getByRole("heading", { name: DOCKER_Q.prompt })).toBeInTheDocument();
    for (const name of [
      "I've used it",
      "I know a little / no example yet",
      "I don't have this skill",
      "Skip",
    ]) {
      // A string name matches the whole accessible name exactly.
      expect(within(current).getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("'I've used it' asks exactly one follow-up for an example, then saves a pending proposal", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "I've used it" }));

    expect(answerPosts()).toHaveLength(0);
    expect(
      within(current).getByRole("heading", { name: /example of using Docker/i }),
    ).toBeInTheDocument();
    await user.type(
      within(current).getByLabelText("Your example"),
      "Containerized our test runner",
    );
    await user.click(within(current).getByRole("button", { name: "Save example" }));

    await waitFor(() => expect(answerPosts()).toHaveLength(1));
    expect(answerPosts()[0].body).toEqual({
      questionId: DOCKER_Q.id,
      choice: "used",
      answer: "Containerized our test runner",
    });
    const proposal = await screen.findByRole("listitem", { name: "Proposal: Docker" });
    expect(within(proposal).getByText(/Containerized our test runner/)).toBeInTheDocument();
    // Then it moves on to the next question (no second follow-up).
    expect(within(current).getByRole("heading", { name: GO_Q.prompt })).toBeInTheDocument();
  });

  it("the follow-up has a way back to the question without sending anything", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "I've used it" }));
    await user.click(within(current).getByRole("button", { name: "Back to the question" }));
    expect(within(current).getByRole("heading", { name: DOCKER_Q.prompt })).toBeInTheDocument();
    expect(answerPosts()).toHaveLength(0);
  });

  it("does not send an empty or over-long example", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "I've used it" }));
    await user.click(within(current).getByRole("button", { name: "Save example" }));
    expect(within(current).getByText(/describe one example/i)).toBeInTheDocument();

    const box = within(current).getByLabelText("Your example");
    await user.click(box);
    await user.paste("x".repeat(1001));
    await user.click(within(current).getByRole("button", { name: "Save example" }));
    expect(within(current).getByText(/at most 1000 characters/i)).toBeInTheDocument();
    expect(answerPosts()).toHaveLength(0);
  });

  it("Skip sends nothing to the server and moves to the next question", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "Skip" }));
    expect(within(current).getByRole("heading", { name: GO_Q.prompt })).toBeInTheDocument();
    expect(answerPosts()).toHaveLength(0);
    expect(screen.queryByRole("listitem", { name: "Proposal: Docker" })).not.toBeInTheDocument();
  });

  it("'I don't have this skill' creates a confirmed-gap proposal that still needs accepting", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "I don't have this skill" }));
    await waitFor(() => expect(answerPosts()).toHaveLength(1));
    expect(answerPosts()[0].body).toMatchObject({ questionId: DOCKER_Q.id, choice: "none" });
    const proposal = await screen.findByRole("listitem", { name: "Proposal: Docker" });
    expect(within(proposal).getByText(/Confirmed gap/)).toBeInTheDocument();
    expect(within(proposal).getByRole("button", { name: "Accept Docker" })).toBeInTheDocument();
  });

  it("shows pending proposals saved earlier and accepts one", async () => {
    serverPending = [answerFrom(DOCKER_Q, "used", "Ran CI in Docker")];
    serverQuestions = [GO_Q];
    const user = userEvent.setup();
    render(<InterviewPage />);
    const proposal = await screen.findByRole("listitem", { name: "Proposal: Docker" });
    await user.click(within(proposal).getByRole("button", { name: "Accept Docker" }));
    await waitFor(() =>
      expect(calls.some((c) => c.url === "/api/interview/answers/answer-Docker/decision")).toBe(
        true,
      ),
    );
    expect(calls.find((c) => c.url.endsWith("/decision"))!.body).toEqual({ decision: "accepted" });
    expect(await screen.findByRole("status")).toHaveTextContent(/Docker.*profile/i);
    expect(screen.queryByRole("listitem", { name: "Proposal: Docker" })).not.toBeInTheDocument();
  });

  it("shows an error, not an empty state, when the questions cannot be loaded", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        json(500, {
          error: { code: "internal", message: "Something went wrong. Please try again." },
        }),
      ),
    );
    render(<InterviewPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong");
    expect(screen.queryByText(/nothing to ask/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Current question" })).not.toBeInTheDocument();
  });

  it("keeps the question on screen when saving an answer fails", async () => {
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    const okFetch = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) =>
        url === "/api/interview/answers" && init?.method === "POST"
          ? json(404, {
              error: { code: "not_found", message: "This question is no longer available." },
            })
          : okFetch(url, init),
      ),
    );
    await user.click(
      within(current).getByRole("button", { name: "I know a little / no example yet" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("no longer available");
    expect(within(current).getByRole("heading", { name: DOCKER_Q.prompt })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "Proposal: Docker" })).not.toBeInTheDocument();
  });

  it("after the last question, says there are no more questions", async () => {
    serverQuestions = [DOCKER_Q];
    const user = userEvent.setup();
    render(<InterviewPage />);
    const current = await screen.findByRole("region", { name: "Current question" });
    await user.click(within(current).getByRole("button", { name: "Skip" }));
    expect(screen.getByText(/no more questions right now/i)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Current question" })).not.toBeInTheDocument();
  });

  it("rejects a proposal without changing anything else", async () => {
    serverPending = [answerFrom(DOCKER_Q, "none", "")];
    const user = userEvent.setup();
    render(<InterviewPage />);
    const proposal = await screen.findByRole("listitem", { name: "Proposal: Docker" });
    await user.click(within(proposal).getByRole("button", { name: "Reject Docker" }));
    await waitFor(() =>
      expect(calls.find((c) => c.url.endsWith("/decision"))?.body).toEqual({
        decision: "rejected",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/rejected/i);
  });

  it("names the skill on every Accept and Reject button (A11Y-2)", async () => {
    serverPending = [answerFrom(DOCKER_Q, "little", ""), answerFrom(GO_Q, "none", "")];
    render(<InterviewPage />);
    await screen.findByRole("listitem", { name: "Proposal: Docker" });
    for (const name of ["Accept Docker", "Reject Docker", "Accept Go", "Reject Go"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });

  it("says when accepting a proposal would not change the skill (INT-1)", async () => {
    serverSkills = [
      { id: DOCKER_Q.id.slice("skill:".length), name: "Docker", status: "unknown", evidence: [] },
      { id: GO_Q.id.slice("skill:".length), name: "Go", status: "self-reported", evidence: [] },
    ];
    serverPending = [answerFrom(DOCKER_Q, "little", ""), answerFrom(GO_Q, "little", "")];
    render(<InterviewPage />);
    const go = await screen.findByRole("listitem", { name: "Proposal: Go" });
    expect(
      await within(go).findByText(/Go is already Self-reported, so accepting changes nothing/),
    ).toBeInTheDocument();
    const docker = screen.getByRole("listitem", { name: "Proposal: Docker" });
    expect(within(docker).getByText(/Status: Self-reported/)).toBeInTheDocument();
    expect(within(docker).queryByText(/changes nothing/)).not.toBeInTheDocument();
  });
});
