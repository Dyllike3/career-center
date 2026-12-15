// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { ALEX_RIVERA_RESUME } from "@/lib/fixtures/resumes";
import {
  buildRequirementsPrompt,
  REQUIREMENTS_SCHEMA,
  validateRequirementExtraction,
} from "@/lib/jobRequirements";
import { buildExtractionPrompt, EXTRACTION_SCHEMA, validateExtraction } from "@/lib/resumeImport";
import { getLlmClient, LlmUnavailableError, resolveLlmProvider, setLlmClientForTests } from ".";

describe("resolveLlmProvider", () => {
  it("uses anthropic when a key is configured, otherwise fake in development", () => {
    expect(resolveLlmProvider({ ANTHROPIC_API_KEY: "x" })).toBe("anthropic");
    expect(resolveLlmProvider({ NODE_ENV: "development" })).toBe("fake");
    expect(resolveLlmProvider({ LLM_PROVIDER: "fake", ANTHROPIC_API_KEY: "x" })).toBe("fake");
  });

  it("refuses the fake provider in production", () => {
    expect(() => resolveLlmProvider({ NODE_ENV: "production" })).toThrow(/production/);
  });

  it("rejects unknown provider names", () => {
    expect(() => resolveLlmProvider({ LLM_PROVIDER: "gpt" })).toThrow(/LLM_PROVIDER/);
  });
});

describe("fake LLM provider", () => {
  afterEach(() => {
    setLlmClientForTests(null);
    vi.unstubAllEnvs();
  });

  it("returns deterministic resume proposals that pass validation, with verbatim quotes", async () => {
    vi.stubEnv("LLM_PROVIDER", "fake");
    const prompt = buildExtractionPrompt(ALEX_RIVERA_RESUME);
    const request = {
      task: "resume-extraction" as const,
      ...prompt,
      schema: EXTRACTION_SCHEMA,
      document: ALEX_RIVERA_RESUME,
      maxTokens: 4000,
    };
    const a = await getLlmClient().completeJson(request);
    const b = await getLlmClient().completeJson(request);
    expect(a).toEqual(b);
    const r = validateExtraction(a, ALEX_RIVERA_RESUME, { skills: [] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byName = Object.fromEntries(r.value.skills.map((s) => [s.name, s]));
    expect(byName.TypeScript).toMatchObject({
      suggestedStatus: "demonstrated",
      evidenceQuote: expect.stringContaining("TypeScript dashboard"),
    });
    expect(byName.Python).toMatchObject({ suggestedStatus: "self-reported" });
    expect(r.value.rejected).toEqual([]);
  });
});

describe("fake LLM provider: jd-extraction", () => {
  afterEach(() => vi.unstubAllEnvs());
  const JD = "Required: TypeScript, React.\nNice to have: GraphQL.\nWe use Git daily.";

  it("is deterministic, classifies lines, and passes the real validator with verbatim quotes", async () => {
    vi.stubEnv("LLM_PROVIDER", "fake");
    const prompt = buildRequirementsPrompt({ title: "Dev", description: JD });
    const request = {
      task: "jd-extraction" as const,
      ...prompt,
      schema: REQUIREMENTS_SCHEMA,
      document: JD,
      maxTokens: 4000,
    };
    const a = await getLlmClient().completeJson(request);
    expect(a).toEqual(await getLlmClient().completeJson(request));
    const r = validateRequirementExtraction(a, JD, []);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const byName = Object.fromEntries(r.value.requirements.map((x) => [x.name, x]));
    expect(byName.TypeScript).toMatchObject({
      importance: "required",
      sourceQuote: "Required: TypeScript, React.",
    });
    expect(byName.GraphQL).toMatchObject({ importance: "preferred" });
    expect(byName.Git).toMatchObject({ importance: "preferred" });
    expect(r.value.rejected).toEqual([]);
  });

  it("finds nothing in a description without known skills and ignores other tasks' shapes", async () => {
    vi.stubEnv("LLM_PROVIDER", "fake");
    const out = await getLlmClient().completeJson({
      task: "jd-extraction",
      system: "",
      user: "",
      schema: {},
      document: "Be kind.",
      maxTokens: 10,
    });
    expect(out).toEqual({ requirements: [] });
  });
});

describe("anthropic provider (not enabled)", () => {
  it("fails with LlmUnavailableError instead of calling anything", async () => {
    vi.stubEnv("LLM_PROVIDER", "anthropic");
    try {
      await expect(
        getLlmClient().completeJson({
          task: "resume-extraction",
          system: "",
          user: "",
          schema: {},
          document: "",
          maxTokens: 10,
        }),
      ).rejects.toBeInstanceOf(LlmUnavailableError);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
