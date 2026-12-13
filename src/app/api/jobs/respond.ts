import { fail, ok } from "@/server/http";
import type { JobResult } from "@/server/services/jobService";

/** Map a service result to the JSON envelope (docs/api-contracts.md). */
export function respond<T>(result: JobResult<T>, status = 200): Response {
  if (result.ok) return ok(result.value, status);
  switch (result.kind) {
    case "validation":
      return fail(400, "validation_failed", result.error, result.fields);
    case "limit":
      return fail(409, "conflict", result.error);
    case "not_found":
      return fail(404, "not_found", "Job not found.");
  }
}

/** Largest accepted request body: 20 000 characters of description plus fields, with headroom. */
export const MAX_JOB_BYTES = 64 * 1024;
