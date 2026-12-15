/** JSON envelope helpers for route handlers (docs/api-contracts.md). */
import type { ApiErrorCode, AuthUser } from "@/lib/contracts";
import type { Result } from "@/lib/profile";
import { getCurrentUser } from "./auth";

const NO_STORE = { "content-type": "application/json", "cache-control": "no-store" };

export function ok<T>(data: T, status = 200): Response {
  return new Response(JSON.stringify({ data }), { status, headers: NO_STORE });
}

export function fail(
  status: number,
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string>,
): Response {
  const error = fields ? { code, message, fields } : { code, message };
  return new Response(JSON.stringify({ error }), { status, headers: NO_STORE });
}

export class PayloadTooLargeError extends Error {}

export class UnsupportedMediaTypeError extends Error {}

/**
 * State-changing requests must declare JSON. A cross-site HTML form can only
 * send form/text content types, so this blocks login/logout CSRF (a JSON
 * content type also forces a CORS preflight for cross-origin fetch).
 */
export function assertJsonRequest(request: Request): void {
  const type = request.headers.get("content-type") ?? "";
  if (!/^application\/json\b/i.test(type)) throw new UnsupportedMediaTypeError();
}

/** Parse a JSON body, enforcing a byte limit. Throws PayloadTooLargeError. */
export async function readJson(request: Request, maxBytes: number): Promise<Result<unknown>> {
  assertJsonRequest(request);
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > maxBytes) throw new PayloadTooLargeError();
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maxBytes) throw new PayloadTooLargeError();
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, error: "Request body must be valid JSON." };
  }
}

type Handler = (request: Request) => Promise<Response>;

/**
 * Turn thrown errors into envelopes: oversized bodies → 413, anything else →
 * a generic 500. Details go to the server log only, never to the client.
 */
export function withErrors(handler: Handler): Handler {
  return async (request: Request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof PayloadTooLargeError) {
        return fail(413, "payload_too_large", "The request is too large.");
      }
      if (error instanceof UnsupportedMediaTypeError) {
        return fail(415, "validation_failed", "Requests must be sent as application/json.");
      }
      console.error("[api] unexpected error:", error instanceof Error ? error.message : error);
      return fail(500, "internal", "Something went wrong. Please try again.");
    }
  };
}

/** Wrap a handler so it only runs for a signed-in user (401 otherwise). */
export function withUser(
  handler: (user: AuthUser, request: Request) => Promise<Response>,
): Handler {
  return withErrors(async (request) => {
    const user = await getCurrentUser();
    if (!user) return fail(401, "unauthorized", "Please sign in.");
    return handler(user, request);
  });
}
