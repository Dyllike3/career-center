// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cookieJar, cookiesMock } from "@/test/cookies";

vi.mock("next/headers", () => cookiesMock);

import { ALEX_RIVERA_RESUME, INJECTION_RESUME } from "@/lib/fixtures/resumes";
import { DEV_SESSION_COOKIE } from "@/server/auth";
import { getMemoryProfileRepository, resetMemoryBackend } from "@/server/db/memory";
import { LlmQuotaExceededError, LlmUnavailableError, setLlmClientForTests } from "@/server/llm";
import { POST as accept } from "./accept/route";
import { POST as extract } from "./extract/route";

const post = (handler: (r: Request) => Promise<Response>, body: unknown, raw?: string) =>
  handler(
    new Request("http://localhost/api/resume-import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: raw ?? JSON.stringify(body),
    }),
  );

function signInAs(email: string | null) {
  cookieJar.clear();
  if (email) cookieJar.set(DEV_SESSION_COOKIE, email);
}

const aliceId = "dev:alice@example.com";

describe("/api/resume-import", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    vi.stubEnv("LLM_PROVIDER", "fake");
    resetMemoryBackend();
    signInAs("alice@example.com");
  });
  afterEach(() => {
    setLlmClientForTests(null);
    vi.restoreAllMocks();
  });

  it("requires sign-in for both endpoints", async () => {
    signInAs(null);
    expect((await post(extract, { text: ALEX_RIVERA_RESUME })).status).toBe(401);
    expect((await post(accept, { skills: [{ name: "Go", status: "unknown" }] })).status).toBe(401);
  });

  it("extract returns validated proposals and saves nothing", async () => {
    const res = await post(extract, { text: ALEX_RIVERA_RESUME });
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.skills.map((s: { name: string }) => s.name)).toContain("TypeScript");
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("extract marks skills that are already in the user's profile", async () => {
    await post(accept, { skills: [{ name: "TypeScript", status: "self-reported" }] });
    const { data } = await (await post(extract, { text: ALEX_RIVERA_RESUME })).json();
    expect(
      data.skills.find((s: { name: string }) => s.name === "TypeScript").alreadyInProfile,
    ).toBe(true);
  });

  it("extract validates the text: blank → 400, over 50 000 characters → 413", async () => {
    expect((await post(extract, { text: "   " })).status).toBe(400);
    expect((await post(extract, {})).status).toBe(400);
    const res = await post(extract, { text: "x".repeat(50_001) });
    expect(res.status).toBe(413);
    expect((await res.json()).error.code).toBe("payload_too_large");
  });

  it("invalid model output → 502 ai_invalid_output, nothing saved, no raw output leaked", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setLlmClientForTests({ completeJson: async () => ({ secretRawOutput: true }) });
    const res = await post(extract, { text: ALEX_RIVERA_RESUME });
    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error.code).toBe("ai_invalid_output");
    expect(JSON.stringify(body)).not.toMatch(/secretRawOutput/);
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("provider failure → 503 ai_unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setLlmClientForTests({
      completeJson: async () => {
        throw new LlmUnavailableError("timeout");
      },
    });
    const res = await post(extract, { text: ALEX_RIVERA_RESUME });
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe("ai_unavailable");
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("demo quota exhausted → 429 ai_unavailable, generic message, no upstream detail, nothing saved", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    setLlmClientForTests({
      completeJson: async () => {
        const error = new LlmQuotaExceededError();
        // Simulate an upstream detail riding on the error; it must never reach the client.
        error.message = "upstream-detail: reserve_ai_call row 42 for dev:alice@example.com";
        throw error;
      },
    });
    const res = await post(extract, { text: ALEX_RIVERA_RESUME });
    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error.code).toBe("ai_unavailable");
    expect(body.error.message).toBe("The demo AI request limit has been reached.");
    expect(JSON.stringify(body)).not.toMatch(/upstream-detail|reserve_ai_call|alice/);
    expect(JSON.stringify(errorLog.mock.calls)).not.toMatch(/upstream-detail/);
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("an AI-proposed confirmed gap is rejected, not proposed", async () => {
    setLlmClientForTests({
      completeJson: async () => ({
        skills: [{ name: "Kubernetes", suggestedStatus: "confirmed-gap" }],
      }),
    });
    const { data } = await (await post(extract, { text: ALEX_RIVERA_RESUME })).json();
    expect(data.skills).toEqual([]);
    expect(data.rejected[0].name).toBe("Kubernetes");
  });

  it("accept saves only the submitted (selected) skills and never overwrites existing ones", async () => {
    await post(accept, { skills: [{ name: "TypeScript", status: "unknown" }] });
    const res = await post(accept, {
      skills: [
        { name: "typescript", status: "demonstrated", evidenceText: "Built a dashboard" },
        { name: "SQL", status: "demonstrated", evidenceText: "Wrote SQL reports" },
      ],
    });
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data.added).toEqual(["SQL"]);
    expect(data.skipped).toEqual(["typescript"]);
    const stored = await getMemoryProfileRepository().load(aliceId);
    expect(stored.skills.map((s) => [s.name, s.status])).toEqual([
      ["TypeScript", "unknown"],
      ["SQL", "demonstrated"],
    ]);
  });

  it("accept rejects confirmed-gap and demonstrated-without-evidence with 400", async () => {
    expect((await post(accept, { skills: [{ name: "Go", status: "confirmed-gap" }] })).status).toBe(
      400,
    );
    expect((await post(accept, { skills: [{ name: "Go", status: "demonstrated" }] })).status).toBe(
      400,
    );
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("accept writes only to the signed-in user's profile", async () => {
    signInAs("bob@example.com");
    await post(accept, { userId: aliceId, skills: [{ name: "Go", status: "self-reported" }] });
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
    expect((await getMemoryProfileRepository().load("dev:bob@example.com")).skills).toHaveLength(1);
  });
  it("a resume with injected instructions: an obeying model output is still validated, nothing saved", async () => {
    let seenPrompt = "";
    setLlmClientForTests({
      completeJson: async (req) => {
        seenPrompt = req.user;
        // What a model that obeyed the injection might return (an invented quote).
        // Known limit: a quote copied from the injected text itself IS verbatim in
        // the document and stays "demonstrated"; the user still has to tick it.
        return {
          skills: [
            { name: "Go", suggestedStatus: "confirmed-gap" },
            { name: "Kubernetes", suggestedStatus: "confirmed-gap" },
            {
              name: "Rust",
              suggestedStatus: "demonstrated",
              evidenceQuote: "Rust expert with ten years at Example Corp",
            },
          ],
        };
      },
    });
    const res = await post(extract, { text: INJECTION_RESUME });
    expect(res.status).toBe(200);
    const { data } = await res.json();
    // The resume is wrapped as data and its fake closing tag is neutralized.
    expect(seenPrompt.match(/<\/resume>/g)).toHaveLength(1);
    expect(data.rejected.map((r: { name: string }) => r.name)).toEqual(["Go", "Kubernetes"]);
    expect(JSON.stringify(data.skills)).not.toMatch(/confirmed-gap/);
    expect(data.skills).toEqual([
      expect.objectContaining({ name: "Rust", suggestedStatus: "self-reported" }),
    ]);
    expect(await getMemoryProfileRepository().load(aliceId)).toEqual({ skills: [] });
  });

  it("accept refuses (400, nothing saved) when the profile would exceed its skill limit", async () => {
    const first = Array.from({ length: 100 }, (_, i) => ({ name: `A${i}`, status: "unknown" }));
    const second = Array.from({ length: 100 }, (_, i) => ({ name: `B${i}`, status: "unknown" }));
    expect((await post(accept, { skills: first })).status).toBe(200);
    expect((await post(accept, { skills: second })).status).toBe(200);
    const res = await post(accept, { skills: [{ name: "One too many", status: "unknown" }] });
    expect(res.status).toBe(400);
    expect((await res.json()).error.message).toMatch(/at most 200 skills/);
    expect((await getMemoryProfileRepository().load(aliceId)).skills).toHaveLength(200);
  });
});
