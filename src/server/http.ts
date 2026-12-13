/** JSON envelope helpers for route handlers (docs/api-contracts.md). */
import type { ApiErrorCode, AuthUser } from "@/lib/contracts";
import type { Result } from "@/lib/profile";

export function ok<T>(data: T, status = 200): Response {
  void data;
  void status;
  throw new Error("not implemented");
}

export function fail(
  status: number,
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string>,
): Response {
  void [status, code, message, fields];
  throw new Error("not implemented");
}

export async function readJson(request: Request, maxBytes: number): Promise<Result<unknown>> {
  void [request, maxBytes];
  throw new Error("not implemented");
}

export function withUser(
  handler: (user: AuthUser, request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  void handler;
  return async () => {
    throw new Error("not implemented");
  };
}
