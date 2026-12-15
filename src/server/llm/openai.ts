import { resolveBackend } from "../config";
import { LlmQuotaExceededError, LlmUnavailableError } from "./errors";
import type { JsonCompletionRequest, LlmClient } from ".";

// Fixed, inexpensive model. No tools, automatic retry, dynamic model choice or
// fake fallback. A reservation is committed before every outbound attempt.
const MODEL = "gpt-6-luna";
const MAX_OUTPUT_TOKENS = 8192;
const MAX_BODY_BYTES = 220000;
const TIMEOUT_MS = 25000;

type RecordValue = Record<string, unknown>;

function record(value: unknown): RecordValue | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as RecordValue)
    : undefined;
}

/** Adapt the two existing server-owned schemas to strict Structured Outputs. */
function strictSchema(request: JsonCompletionRequest): RecordValue {
  const key = request.task === "resume-extraction" ? "skills" : "requirements";
  const list = record(record(request.schema.properties)?.[key]);
  const items = record(list?.items);
  const fields = record(items?.properties);
  if (!list || !items || !fields) {
    throw new LlmUnavailableError("Extraction schema is unavailable.");
  }
  // Both existing schemas already disallow extra properties. Strict mode
  // requires every property; optional quotes are represented by an empty string.
  return {
    ...request.schema,
    properties: {
      [key]: { ...list, items: { ...items, required: Object.keys(fields) } },
    },
  };
}

async function reserveDemoCall(): Promise<void> {
  let allowed: boolean;
  try {
    if (resolveBackend() !== "supabase") {
      throw new Error("Database required");
    }
    const { createSupabaseServerClient } = await import("../supabase/server");
    const db = await createSupabaseServerClient();
    const { data, error } = await db.rpc("reserve_ai_call");
    if (error || typeof data !== "boolean") throw new Error("Reservation unavailable");
    allowed = data;
  } catch {
    throw new LlmUnavailableError("AI quota verification failed.");
  }
  if (!allowed) throw new LlmQuotaExceededError();
}

/** No raw provider data is included in any thrown/logged error. */
function parseResponse(raw: unknown): unknown {
  const result = record(raw);
  if (result?.status !== "completed" || !Array.isArray(result.output)) {
    throw new LlmUnavailableError("OpenAI did not complete the extraction.");
  }
  let text = "";
  for (const item of result.output) {
    const message = record(item);
    if (message?.type !== "message") continue;
    if (
      (message.status !== undefined && message.status !== "completed") ||
      !Array.isArray(message.content)
    ) {
      throw new LlmUnavailableError("OpenAI did not complete the extraction.");
    }
    for (const part of message.content) {
      const content = record(part);
      if (content?.type === "refusal") {
        throw new LlmUnavailableError("OpenAI declined the extraction.");
      }
      if (content?.type === "output_text" && typeof content.text === "string") {
        text += content.text;
      }
    }
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new LlmUnavailableError("OpenAI returned invalid JSON.");
  }
}

export class OpenAiClient implements LlmClient {
  async completeJson(request: JsonCompletionRequest): Promise<unknown> {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new LlmUnavailableError("OpenAI is not configured.");
    const body = JSON.stringify({
      model: MODEL,
      store: false,
      reasoning: { effort: "none" },
      max_output_tokens: Math.min(MAX_OUTPUT_TOKENS, Math.max(16, request.maxTokens)),
      service_tier: "default",
      input: [
        {
          role: "developer",
          content:
            request.system +
            "\nReturn an empty string for an optional quote when none is available.",
        },
        { role: "user", content: request.user },
      ],
      text: {
        format: {
          type: "json_schema",
          name: request.task.replaceAll("-", "_"),
          strict: true,
          schema: strictSchema(request),
        },
      },
    });
    if (new TextEncoder().encode(body).length > MAX_BODY_BYTES) {
      throw new LlmUnavailableError("Extraction input is too large for the AI demo.");
    }
    await reserveDemoCall();

    let raw: unknown;
    try {
      const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        body,
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new Error("Non-success response");
      raw = await response.json();
    } catch {
      throw new LlmUnavailableError("OpenAI request failed.");
    }
    return parseResponse(raw);
  }
}
