/**
 * LLM client interface (issue #3). Server-only: API keys never reach the
 * browser. Providers:
 * - "fake": deterministic, offline; for development, tests, and E2E. Refused
 *   in production and on Vercel.
 * - "openai": explicitly selected, real Responses API with persistent demo quota.
 * - "anthropic": NOT ENABLED YET. Using the official @anthropic-ai/sdk needs
 *   the user's approval for a new dependency (requested 2026-12-12). Until
 *   then it fails with LlmUnavailableError and nothing is called or billed.
 */
import { assertTestBackendAllowed } from "../config";
import { FakeLlmClient } from "./fake";
import { LlmUnavailableError } from "./errors";
import { OpenAiClient } from "./openai";

export { LlmUnavailableError, LlmQuotaExceededError } from "./errors";

export type LlmProvider = "anthropic" | "fake" | "openai";

export interface JsonCompletionRequest {
  /** Identifies the task so the fake provider can answer deterministically. */
  task: "resume-extraction" | "jd-extraction";
  system: string;
  user: string;
  /** JSON Schema the output must follow. */
  schema: Record<string, unknown>;
  /** Untrusted source document (also embedded in `user`). */
  document: string;
  maxTokens: number;
}

export interface LlmClient {
  /** Returns the model's JSON output, parsed but NOT validated. */
  completeJson(request: JsonCompletionRequest): Promise<unknown>;
}


type Env = Record<string, string | undefined>;

export function resolveLlmProvider(env: Env = process.env): LlmProvider {
  const explicit = env.LLM_PROVIDER;
  if (
    explicit !== undefined &&
    explicit !== "" &&
    explicit !== "anthropic" &&
    explicit !== "fake" &&
    explicit !== "openai"
  ) {
    throw new Error(`Unknown LLM_PROVIDER "${explicit}" (use "anthropic", "openai" or "fake").`);
  }
  const provider: LlmProvider =
    explicit === "anthropic" || explicit === "fake" || explicit === "openai"
      ? explicit
      : env.ANTHROPIC_API_KEY
        ? "anthropic"
        : "fake";
  if (provider === "fake") assertTestBackendAllowed("The fake LLM provider", env);
  return provider;
}

class AnthropicNotEnabledClient implements LlmClient {
  async completeJson(): Promise<unknown> {
    throw new LlmUnavailableError(
      "The Anthropic provider is not enabled yet (the @anthropic-ai/sdk dependency is awaiting approval).",
    );
  }
}

let override: LlmClient | null = null;

export function getLlmClient(): LlmClient {
  if (override) return override;
  const provider = resolveLlmProvider();
  if (provider === "openai") return new OpenAiClient();
  return provider === "fake" ? new FakeLlmClient() : new AnthropicNotEnabledClient();
}

/** Tests only: replace the client (pass null to restore). */
export function setLlmClientForTests(client: LlmClient | null): void {
  override = client;
}
