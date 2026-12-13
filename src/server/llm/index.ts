/**
 * LLM client interface (issue #3). STUB for the RED commit.
 */
export type LlmProvider = "anthropic" | "fake";

export interface JsonCompletionRequest {
  /** Identifies the task so the fake provider can answer deterministically. */
  task: "resume-extraction";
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

/** The provider failed or is not configured. Nothing was saved. */
export class LlmUnavailableError extends Error {}

type Env = Record<string, string | undefined>;

export function resolveLlmProvider(env: Env = process.env): LlmProvider {
  void env;
  throw new Error("not implemented");
}

export function getLlmClient(): LlmClient {
  throw new Error("not implemented");
}

export function setLlmClientForTests(client: LlmClient | null): void {
  void client;
  throw new Error("not implemented");
}
