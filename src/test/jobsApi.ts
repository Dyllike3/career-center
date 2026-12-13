/**
 * Component-test double for /api/jobs. Stubs global fetch with an in-memory list that uses
 * the real domain validators, so page tests exercise the real client code against the
 * same rules as the server.
 */
import { vi } from "vitest";
import type { TargetJob } from "@/lib/contracts";
import {
  applyJobPatch,
  buildJob,
  validateJobInput,
  validateJobPatch,
} from "@/lib/jobs";

export interface JobsApiMock {
  /** What the "server" currently stores. */
  stored(): TargetJob[];
  /** Make the next request fail with a 500 envelope. */
  failNext(): void;
  /** Requests received, as "METHOD path". */
  requests(): string[];
}

export function installJobsApi(
  initial: TargetJob[] = [],
  options: { failLoad?: boolean } = {},
): JobsApiMock {
  let jobs: TargetJob[] = structuredClone(initial);
  let failNext = false;
  let nextId = 1;
  const requests: string[] = [];

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  const error = (
    status: number,
    code: string,
    message: string,
    fields?: Record<string, string>,
  ) =>
    json(status, {
      error: fields ? { code, message, fields } : { code, message },
    });

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      const method = (init?.method ?? "GET").toUpperCase();
      const path = new URL(url, "http://localhost").pathname;
      requests.push(`${method} ${path}`);
      if (failNext) {
        failNext = false;
        return error(
          500,
          "internal",
          "Something went wrong. Please try again.",
        );
      }
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;

      if (path === "/api/jobs" && method === "GET") {
        if (options.failLoad)
          return error(500, "internal", "Something went wrong.");
        return json(200, { data: [...jobs].reverse() });
      }
      if (path === "/api/jobs" && method === "POST") {
        const result = validateJobInput(body);
        if (!result.ok)
          return error(400, "validation_failed", result.error, result.fields);
        const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`;
        const job = buildJob(result.value, {
          id,
          now: new Date().toISOString(),
        });
        jobs.push(job);
        return json(201, { data: job });
      }
      const match = /^\/api\/jobs\/([^/]+)$/.exec(path);
      if (match) {
        const index = jobs.findIndex((j) => j.id === match[1]);
        if (index === -1) return error(404, "not_found", "Job not found.");
        if (method === "PATCH") {
          const result = validateJobPatch(body);
          if (!result.ok)
            return error(400, "validation_failed", result.error, result.fields);
          jobs[index] = applyJobPatch(jobs[index], result.value);
          return json(200, { data: jobs[index] });
        }
        if (method === "DELETE") {
          jobs = jobs.filter((j) => j.id !== match[1]);
          return json(200, { data: { id: match[1] } });
        }
        if (method === "GET") return json(200, { data: jobs[index] });
      }
      return error(404, "not_found", "Not found.");
    }),
  );

  return {
    stored: () => jobs,
    failNext: () => {
      failNext = true;
    },
    requests: () => requests,
  };
}
