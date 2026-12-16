// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildExtractionPrompt, EXTRACTION_SCHEMA, validateExtraction } from "@/lib/resumeImport";
import {
  buildRequirementsPrompt,
  REQUIREMENTS_SCHEMA,
  validateRequirementExtraction,
} from "@/lib/jobRequirements";
import {
  getLlmClient,
  LlmQuotaExceededError,
  LlmUnavailableError,
  resolveLlmProvider,
  type JsonCompletionRequest,
} from ".";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("../supabase/server", () => ({
  createSupabaseServerClient: async () => ({ rpc }),
}));

const resume = "Built a TypeScript dashboard for a synthetic portfolio project.";
const jd = "Required: React. Preferred: SQL.";
const skills = {
  skills: [{ name: "TypeScript", suggestedStatus: "demonstrated", evidenceQuote: resume }],
};
const requirements = {
  requirements: [{ name: "React", importance: "required", sourceQuote: "Required: React." }],
};

function resumeRequest(): JsonCompletionRequest {
  return {
    task: "resume-extraction",
    ...buildExtractionPrompt(resume),
    schema: EXTRACTION_SCHEMA,
    document: resume,
    maxTokens: 16000,
  };
}

function jdRequest(): JsonCompletionRequest {
  return {
    task: "jd-extraction",
    ...buildRequirementsPrompt({ title: "Developer", description: jd }),
    schema: REQUIREMENTS_SCHEMA,
    document: jd,
    maxTokens: 4000,
  };
}

function completed(value: unknown) {
  return {
    status: "completed",
    output: [
      {
        type: "message",
        status: "completed",
        content: [{ type: "output_text", text: JSON.stringify(value) }],
      },
    ],
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status });
}

describe("OpenAI demo provider", () => {
  const send = vi.fn();

  beforeEach(() => {
    vi.stubEnv("LLM_PROVIDER", "openai");
    vi.stubEnv("CAREER_CENTER_BACKEND", "supabase");
    vi.stubEnv("OPENAI_API_KEY", "fixture");
    rpc.mockReset().mockResolvedValue({ data: true, error: null });
    send.mockReset().mockResolvedValue(jsonResponse(completed(skills)));
    vi.stubGlobal("fetch", send);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("requires an explicit OpenAI selection and does not silently switch an existing provider", () => {
    expect(resolveLlmProvider({ LLM_PROVIDER: "openai" })).toBe("openai");
    expect(resolveLlmProvider({ LLM_PROVIDER: "anthropic", OPENAI_API_KEY: "x" })).toBe(
      "anthropic",
    );
    expect(resolveLlmProvider({ NODE_ENV: "development", OPENAI_API_KEY: "x" })).toBe("fake");
  });

  it("reserves once, sends a bounded structured request, and preserves the resume validator", async () => {
    const request = resumeRequest();
    const result = await getLlmClient().completeJson(request);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("reserve_ai_call");
    expect(send).toHaveBeenCalledTimes(1);
    expect(rpc.mock.invocationCallOrder[0]).toBeLessThan(send.mock.invocationCallOrder[0]);
    const [url, init] = send.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(init).toMatchObject({ method: "POST", redirect: "error", cache: "no-store" });
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer fixture");
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({
      model: "gpt-6-luna",
      store: false,
      max_output_tokens: 8192,
      reasoning: { effort: "none" },
      text: {
        format: {
          type: "json_schema",
          strict: true,
          schema: {
            properties: {
              skills: { items: { required: ["name", "suggestedStatus", "evidenceQuote"] } },
            },
          },
        },
      },
    });
    expect(body.tools).toBeUndefined();
    expect(body.input[1].content).toBe(request.user);
    expect(validateExtraction(result, resume, { skills: [] })).toMatchObject({
      ok: true,
      value: { skills: [{ name: "TypeScript", suggestedStatus: "demonstrated" }] },
    });
    expect(EXTRACTION_SCHEMA).toEqual(request.schema);
  });

  it("keeps the JD schema and downstream requirement validation", async () => {
    send.mockResolvedValueOnce(jsonResponse(completed(requirements)));
    const result = await getLlmClient().completeJson(jdRequest());
    const body = JSON.parse(send.mock.calls[0][1].body);
    expect(body.max_output_tokens).toBe(4000);
    expect(body.text.format.schema.properties.requirements.items.required).toEqual([
      "name",
      "importance",
      "sourceQuote",
    ]);
    expect(validateRequirementExtraction(result, jd, [])).toMatchObject({
      ok: true,
      value: { requirements: [{ name: "React", importance: "required" }] },
    });
  });

  it("does not contact OpenAI when no quota reservation is available", async () => {
    rpc.mockResolvedValueOnce({ data: false, error: null });
    // The quota-specific subclass is what the routes map to 429; the parent class maps to 503.
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toBeInstanceOf(
      LlmQuotaExceededError,
    );
    expect(send).not.toHaveBeenCalled();
  });

  it("fails closed when quota RPC fails", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "private detail" } });
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toBeInstanceOf(
      LlmUnavailableError,
    );
    expect(send).not.toHaveBeenCalled();
  });

  it("fails closed with no configured key", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toBeInstanceOf(
      LlmUnavailableError,
    );
    expect(rpc).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("rejects oversized outbound payloads before reservation", async () => {
    await expect(
      getLlmClient().completeJson({ ...resumeRequest(), user: "x".repeat(221000) }),
    ).rejects.toBeInstanceOf(LlmUnavailableError);
    expect(rpc).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    { status: "incomplete", output: [] },
    {
      status: "completed",
      output: [{ type: "message", content: [{ type: "refusal", refusal: "no" }] }],
    },
    {
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text: "{broken" }] }],
    },
  ])("rejects incomplete, refused or invalid output without retry", async (body) => {
    send.mockResolvedValueOnce(jsonResponse(body));
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toBeInstanceOf(
      LlmUnavailableError,
    );
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("masks upstream failures and does not retry", async () => {
    send.mockResolvedValueOnce(
      jsonResponse({ error: { message: "private upstream detail" } }, 429),
    );
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toThrow(
      /^OpenAI request failed\.$/,
    );
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("masks transport failures and never makes another request", async () => {
    send.mockRejectedValueOnce(new Error("private network detail"));
    await expect(getLlmClient().completeJson(resumeRequest())).rejects.toThrow(
      /^OpenAI request failed\.$/,
    );
    expect(send).toHaveBeenCalledTimes(1);
  });
});
