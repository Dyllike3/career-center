/**
 * Component-test double for /api/jobs. Stubs global fetch with an in-memory list that uses
 * the real domain validators, so page tests exercise the real client code against the
 * same rules as the server.
 */
import { vi } from "vitest";
import type { TargetJob } from "@/lib/contracts";
import { applyJobPatch, buildJob, validateJobInput, validateJobPatch } from "@/lib/jobs";
import {
  applyAcceptedRequirements,
  validateRequirementAcceptance,
  validateRequirementExtraction,
} from "@/lib/jobRequirements";

export interface JobsApiMock {
  /** What the "server" currently stores. */
  stored(): TargetJob[];
  /** Make the next request fail with an error envelope (default 500; 401 = signed out; 502/503 = AI). */
  failNext(status?: 500 | 401 | 502 | 503): void;
  /** What the pretend model returns for the next "find requirements" calls (raw, unvalidated). */
  setModelOutput(output: unknown): void;
  /** Delete a job behind the page's back (as if from another tab). */
  removeOnServer(id: string): void;
  /** Make the list request fail or succeed from now on. */
  setFailLoad(fail: boolean): void;
  /** Hold the next request until the returned function is called (to test in-flight states). */
  holdNext(): () => void;
  /** Requests received, as "METHOD path". */
  requests(): string[];
}

export function installJobsApi(
  initial: TargetJob[] = [],
  options: { failLoad?: boolean } = {},
): JobsApiMock {
  let jobs: TargetJob[] = structuredClone(initial);
  let failNext: 500 | 401 | 502 | 503 | null = null;
  let modelOutput: unknown = { requirements: [] };
  let nextRequirement = 1;
  let failLoad = options.failLoad ?? false;
  let nextId = 1;
  const requests: string[] = [];
  let hold: Promise<void> | null = null;

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json" },
    });
  const error = (status: number, code: string, message: string, fields?: Record<string, string>) =>
    json(status, {
      error: fields ? { code, message, fields } : { code, message },
    });

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = (init?.method ?? "GET").toUpperCase();
      const path = new URL(url, "http://localhost").pathname;
      requests.push(`${method} ${path}`);
      if (hold) {
        const pending = hold;
        hold = null;
        await pending;
      }
      if (failNext) {
        const status = failNext;
        failNext = null;
        if (status === 401) return error(401, "unauthorized", "Please sign in.");
        if (status === 502)
          return error(502, "ai_invalid_output", "The AI returned something we could not use.");
        if (status === 503)
          return error(503, "ai_unavailable", "The AI service is unavailable right now.");
        return error(500, "internal", "Something went wrong. Please try again.");
      }
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;

      if (path === "/api/jobs" && method === "GET") {
        if (failLoad) return error(500, "internal", "Something went wrong.");
        return json(200, { data: [...jobs].reverse() });
      }
      if (path === "/api/jobs" && method === "POST") {
        const result = validateJobInput(body);
        if (!result.ok) return error(400, "validation_failed", result.error, result.fields);
        const id = `00000000-0000-4000-8000-${String(nextId++).padStart(12, "0")}`;
        const job = buildJob(result.value, {
          id,
          now: new Date().toISOString(),
        });
        jobs.push(job);
        return json(201, { data: job });
      }
      const extract = /^\/api\/jobs\/([^/]+)\/extract-requirements$/.exec(path);
      if (extract && method === "POST") {
        const found = jobs.find((j) => j.id === extract[1]);
        if (!found) return error(404, "not_found", "Job not found.");
        if (!found.description) {
          return error(400, "validation_failed", "Add a description first.", {
            description: "Add a job description first.",
          });
        }
        const result = validateRequirementExtraction(
          modelOutput,
          found.description,
          found.requirements,
        );
        if (!result.ok)
          return error(502, "ai_invalid_output", "The AI returned something we could not use.");
        return json(200, { data: result.value });
      }
      const accept = /^\/api\/jobs\/([^/]+)\/requirements$/.exec(path);
      if (accept && method === "POST") {
        const index = jobs.findIndex((j) => j.id === accept[1]);
        if (index === -1) return error(404, "not_found", "Job not found.");
        const parsed = validateRequirementAcceptance(body, jobs[index].description ?? "");
        if (!parsed.ok) return error(400, "validation_failed", parsed.error, parsed.fields);
        const applied = applyAcceptedRequirements(jobs[index].requirements, parsed.value, () => {
          return `00000000-0000-4000-9000-${String(nextRequirement++).padStart(12, "0")}`;
        });
        jobs[index] = { ...jobs[index], requirements: applied.requirements };
        return json(200, {
          data: { job: jobs[index], added: applied.added, skipped: applied.skipped },
        });
      }
      const removeReq = /^\/api\/jobs\/([^/]+)\/requirements\/([^/]+)$/.exec(path);
      if (removeReq && method === "DELETE") {
        const index = jobs.findIndex((j) => j.id === removeReq[1]);
        if (index === -1 || !jobs[index].requirements.some((r) => r.id === removeReq[2])) {
          return error(404, "not_found", "Requirement not found.");
        }
        jobs[index] = {
          ...jobs[index],
          requirements: jobs[index].requirements.filter((r) => r.id !== removeReq[2]),
        };
        return json(200, { data: { id: removeReq[2] } });
      }
      const match = /^\/api\/jobs\/([^/]+)$/.exec(path);
      if (match) {
        const index = jobs.findIndex((j) => j.id === match[1]);
        if (index === -1) return error(404, "not_found", "Job not found.");
        if (method === "PATCH") {
          const result = validateJobPatch(body);
          if (!result.ok) return error(400, "validation_failed", result.error, result.fields);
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
    failNext: (status = 500) => {
      failNext = status;
    },
    setModelOutput: (output) => {
      modelOutput = output;
    },
    removeOnServer: (id) => {
      jobs = jobs.filter((j) => j.id !== id);
    },
    setFailLoad: (fail) => {
      failLoad = fail;
    },
    holdNext: () => {
      let release!: () => void;
      hold = new Promise<void>((resolve) => {
        release = resolve;
      });
      return release;
    },
    requests: () => requests,
  };
}
