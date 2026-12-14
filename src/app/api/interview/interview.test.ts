// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import type { InterviewAnswer, InterviewQuestion } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import {
  getMemoryInterviewRepository,
  getMemoryProfileRepository,
  resetMemoryBackend,
} from "@/server/db/memory";
import { GET as listAnswers, POST as answer } from "./answers/route";
import { POST as decide } from "./answers/[id]/decision/route";
import { POST as questions } from "./questions/route";

const aliceId = "dev:alice@example.com";
const bobId = "dev:bob@example.com";

const DOCKER = "11111111-1111-4111-8111-111111111111";
const PYTHON = "22222222-2222-4222-8222-222222222222";
const TS = "33333333-3333-4333-8333-333333333333";

const aliceProfile: Profile = {
  skills: [
    { id: PYTHON, name: "Python", status: "self-reported", evidence: [] },
    { id: DOCKER, name: "Docker", status: "unknown", evidence: [] },
    {
      id: TS,
      name: "TypeScript",
      status: "demonstrated",
      evidence: [{ id: "44444444-4444-4444-8444-444444444444", text: "Built Career Center" }],
    },
  ],
};

function signInAs(email: string | null) {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
}

const req = (method: string, body?: unknown, raw?: string) =>
  new Request("http://localhost/api/interview", {
    method,
    headers: { "content-type": "application/json" },
    body: method === "GET" ? undefined : (raw ?? JSON.stringify(body ?? {})),
  });

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function getQuestions(): Promise<InterviewQuestion[]> {
  const res = await questions(req("POST", {}));
  expect(res.status).toBe(200);
  return (await res.json()).data.questions;
}

async function postAnswer(body: unknown): Promise<Response> {
  return answer(req("POST", body));
}

async function answerFor(
  skillName: string,
  choice: string,
  text?: string,
): Promise<InterviewAnswer> {
  const q = (await getQuestions()).find((x) => x.skillName === skillName)!;
  const res = await postAnswer({ questionId: q.id, choice, answer: text });
  expect(res.status).toBe(200);
  return (await res.json()).data;
}

const stored = (userId = aliceId) => getMemoryProfileRepository().load(userId);

describe("/api/interview", () => {
  beforeEach(async () => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    vi.stubEnv("LLM_PROVIDER", "fake");
    resetMemoryBackend();
    await getMemoryProfileRepository().replace(aliceId, aliceProfile);
    signInAs("alice@example.com");
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requires sign-in for every endpoint (401)", async () => {
    signInAs(null);
    expect((await questions(req("POST", {}))).status).toBe(401);
    expect((await listAnswers(req("GET"))).status).toBe(401);
    expect((await postAnswer({ questionId: "skill:x", choice: "none" })).status).toBe(401);
    expect((await decide(req("POST", { decision: "accepted" }), ctx("any"))).status).toBe(401);
  });

  it("generates questions from the signed-in user's profile only, per the selection table", async () => {
    const qs = await getQuestions();
    expect(qs.map((q) => [q.skillName, q.reason])).toEqual([
      ["Docker", "unknown"],
      ["Python", "unproven"],
    ]);
    signInAs("bob@example.com");
    expect(await getQuestions()).toEqual([]);
  });

  it("an answer creates a pending proposal and leaves the profile unchanged", async () => {
    const a = await answerFor("Docker", "used", "Containerized our test runner");
    expect(a).toMatchObject({
      skillId: DOCKER,
      skillName: "Docker",
      choice: "used",
      decision: "pending",
      proposedStatus: "self-reported",
      proposedEvidence: "Containerized our test runner",
    });
    expect(typeof a.id).toBe("string");
    expect(await stored()).toEqual(aliceProfile);
  });

  it("each server-side choice creates the specified proposal; profile unchanged", async () => {
    const little = await answerFor("Python", "little");
    expect(little).toMatchObject({ proposedStatus: "self-reported", decision: "pending" });
    expect(little.proposedEvidence).toBeUndefined();
    const none = await answerFor("Docker", "none");
    expect(none).toMatchObject({ proposedStatus: "confirmed-gap", decision: "pending" });
    expect(await stored()).toEqual(aliceProfile);
  });

  it("skip is never accepted by the server, so it can never change a status or confirm a gap", async () => {
    const [q] = await getQuestions();
    const res = await postAnswer({ questionId: q.id, choice: "skip" });
    expect(res.status).toBe(400);
    expect(await stored()).toEqual(aliceProfile);
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toEqual([]);
  });

  it("validates answers: example required for 'used', at most 1000 characters → 400", async () => {
    const [q] = await getQuestions();
    for (const body of [
      { questionId: q.id, choice: "used" },
      { questionId: q.id, choice: "used", answer: "  " },
      { questionId: q.id, choice: "used", answer: "x".repeat(1001) },
      { questionId: q.id, choice: "maybe" },
    ]) {
      const res = await postAnswer(body);
      expect(res.status).toBe(400);
      expect((await res.json()).error.code).toBe("validation_failed");
    }
    expect((await answer(req("POST", undefined, "{not json"))).status).toBe(400);
  });

  it("answering about a skill that is not askable (demonstrated, or not in the profile) → 404", async () => {
    expect((await postAnswer({ questionId: `skill:${TS}`, choice: "none" })).status).toBe(404);
    expect(
      (
        await postAnswer({
          questionId: "skill:55555555-5555-4555-8555-555555555555",
          choice: "none",
        })
      ).status,
    ).toBe(404);
    expect((await postAnswer({ questionId: "garbage", choice: "none" })).status).toBe(404);
  });

  it("pending answers persist on the server and a skill with a pending answer is not asked again", async () => {
    const a = await answerFor("Docker", "little");
    const res = await listAnswers(req("GET"));
    expect(res.status).toBe(200);
    expect((await res.json()).data.answers).toEqual([a]);
    expect((await getQuestions()).map((q) => q.skillName)).toEqual(["Python"]);
  });

  it("accept applies the proposal via the profile service (evidence + status)", async () => {
    const a = await answerFor("Docker", "used", "Containerized our test runner");
    const res = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
    expect(res.status).toBe(200);
    const { data } = await res.json();
    const docker = (await stored()).skills.find((s) => s.id === DOCKER)!;
    expect(docker.status).toBe("self-reported");
    expect(docker.evidence.map((e) => e.text)).toEqual(["Containerized our test runner"]);
    expect(data.profile).toEqual(await stored());
    expect(data.answer).toMatchObject({ id: a.id, decision: "accepted" });
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toEqual([]);
  });

  it("accepting 'I don't have this skill' confirms the gap the user stated", async () => {
    const a = await answerFor("Python", "none");
    expect((await decide(req("POST", { decision: "accepted" }), ctx(a.id))).status).toBe(200);
    expect((await stored()).skills.find((s) => s.id === PYTHON)!.status).toBe("confirmed-gap");
  });

  it("reject leaves the profile unchanged and closes the proposal", async () => {
    const a = await answerFor("Docker", "none");
    const res = await decide(req("POST", { decision: "rejected" }), ctx(a.id));
    expect(res.status).toBe(200);
    expect((await res.json()).data.answer.decision).toBe("rejected");
    expect(await stored()).toEqual(aliceProfile);
  });

  it("a decided answer cannot be decided again (409)", async () => {
    const a = await answerFor("Docker", "little");
    await decide(req("POST", { decision: "rejected" }), ctx(a.id));
    const res = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
    expect(res.status).toBe(409);
    expect(await stored()).toEqual(aliceProfile);
  });

  it("accepting after the skill was removed → 409, answer stays pending, profile unchanged", async () => {
    const a = await answerFor("Docker", "little");
    const without = { skills: aliceProfile.skills.filter((s) => s.id !== DOCKER) };
    await getMemoryProfileRepository().replace(aliceId, without);
    const res = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
    expect(res.status).toBe(409);
    expect(await stored()).toEqual(without);
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toHaveLength(1);
  });

  it("validates the decision body (400)", async () => {
    const a = await answerFor("Docker", "little");
    expect((await decide(req("POST", { decision: "pending" }), ctx(a.id))).status).toBe(400);
    expect((await decide(req("POST", {}), ctx(a.id))).status).toBe(400);
  });

  it("isolation: user B cannot list or decide user A's answers, and a body userId is ignored", async () => {
    const a = await answerFor("Docker", "none");
    signInAs("bob@example.com");
    await getMemoryProfileRepository().replace(bobId, aliceProfile);

    expect((await (await listAnswers(req("GET"))).json()).data.answers).toEqual([]);
    const res = await decide(req("POST", { decision: "accepted", userId: aliceId }), ctx(a.id));
    expect(res.status).toBe(404);

    signInAs("alice@example.com");
    expect(await stored()).toEqual(aliceProfile);
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toEqual([a]);
    expect(await stored(bobId)).toEqual(aliceProfile);
  });

  // --- Review fixes (evidence/p3/reviews/T6-ai-review.md, findings 4, 5, 9, 10, 11) ---

  it("two overlapping accepts of the same answer apply it exactly once (one 200, one 409)", async () => {
    const a = await answerFor("Docker", "used", "Containerized our test runner");
    // Deterministic interleaving: the second accept runs completely while the
    // first one is at its repo.decide() call (two tabs, or a client retry).
    const repo = getMemoryInterviewRepository();
    const original = repo.decide.bind(repo);
    let nested = false;
    let second: Response | undefined;
    vi.spyOn(repo, "decide").mockImplementation(async (...args) => {
      if (!nested) {
        nested = true; // set before awaiting, so the nested request passes straight through
        second = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
      }
      return original(...args);
    });
    const first = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
    expect([first.status, second!.status].sort()).toEqual([200, 409]);
    const docker = (await stored()).skills.find((s) => s.id === DOCKER)!;
    expect(docker.evidence).toHaveLength(1);
  });

  it("if saving the profile fails after the answer was claimed, the answer is pending again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const a = await answerFor("Docker", "little");
    vi.spyOn(getMemoryProfileRepository(), "replace").mockRejectedValueOnce(new Error("db down"));
    const res = await decide(req("POST", { decision: "accepted" }), ctx(a.id));
    expect(res.status).toBe(500);
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toEqual([a]);
    expect(await stored()).toEqual(aliceProfile);
  });

  it("a second answer for a skill that already has a pending answer → 409, nothing stored", async () => {
    await answerFor("Docker", "none");
    const res = await postAnswer({
      questionId: `skill:${DOCKER}`,
      choice: "used",
      answer: "Ran CI in Docker",
    });
    expect(res.status).toBe(409);
    expect((await res.json()).error.code).toBe("conflict");
    expect((await (await listAnswers(req("GET"))).json()).data.answers).toHaveLength(1);
  });

  it("after a decision, the skill can be asked about and answered again", async () => {
    const a = await answerFor("Docker", "none");
    await decide(req("POST", { decision: "rejected" }), ctx(a.id));
    expect((await getQuestions()).map((q) => q.skillName)).toContain("Docker");
    expect((await postAnswer({ questionId: `skill:${DOCKER}`, choice: "little" })).status).toBe(
      200,
    );
  });

  it("text sent with 'little' or 'none' is not stored (only 'used' carries an example)", async () => {
    const res = await postAnswer({
      questionId: `skill:${DOCKER}`,
      choice: "none",
      answer: "some text",
    });
    expect((await res.json()).data.answer).toBe("");
  });

  it("the questions endpoint ignores a userId in the body", async () => {
    signInAs("bob@example.com");
    const res = await questions(req("POST", { userId: aliceId }));
    expect((await res.json()).data.questions).toEqual([]);
  });

  it("an unknown answer id → 404", async () => {
    expect((await decide(req("POST", { decision: "accepted" }), ctx("nope"))).status).toBe(404);
  });
});
