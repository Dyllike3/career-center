import type { AuthUser, TargetJob } from "@/lib/contracts";
import {
  applyJobPatch,
  buildJob,
  JOB_LIMITS,
  validateJobInput,
  validateJobPatch,
} from "@/lib/jobs";
import { isUuid } from "@/lib/profileInput";
import { getJobRepository } from "../db/jobs";
import type { JobRepository } from "../db/jobs/types";

export type JobResult<T> =
  | { ok: true; value: T }
  | {
      ok: false;
      kind: "validation";
      error: string;
      fields: Record<string, string>;
    }
  | { ok: false; kind: "not_found" }
  | { ok: false; kind: "limit"; error: string };

export interface JobService {
  list(): Promise<TargetJob[]>;
  get(id: string): Promise<JobResult<TargetJob>>;
  /** Validate untrusted input and save a new job. */
  create(input: unknown): Promise<JobResult<TargetJob>>;
  /** Validate untrusted input and apply it to the user's own job. */
  update(id: string, input: unknown): Promise<JobResult<TargetJob>>;
  remove(id: string): Promise<JobResult<void>>;
}

export interface JobServiceDeps {
  newId: () => string;
  now: () => string;
}

const defaultDeps: JobServiceDeps = {
  newId: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
};

const NOT_FOUND = { ok: false, kind: "not_found" } as const;

/** All operations are scoped to `user`, which must come from the session. */
export function createJobService(
  repo: JobRepository,
  user: AuthUser,
  deps: JobServiceDeps = defaultDeps,
): JobService {
  return {
    list: () => repo.list(user.id),

    async get(id) {
      if (!isUuid(id)) return NOT_FOUND;
      const job = await repo.get(user.id, id);
      return job ? { ok: true, value: job } : NOT_FOUND;
    },

    async create(input) {
      const parsed = validateJobInput(input);
      if (!parsed.ok)
        return {
          ok: false,
          kind: "validation",
          error: parsed.error,
          fields: parsed.fields,
        };
      if ((await repo.list(user.id)).length >= JOB_LIMITS.maxJobsPerUser) {
        return {
          ok: false,
          kind: "limit",
          error: `You can save up to ${JOB_LIMITS.maxJobsPerUser} target jobs. Delete one to add another.`,
        };
      }
      const job = buildJob(parsed.value, { id: deps.newId(), now: deps.now() });
      await repo.create(user.id, job);
      return { ok: true, value: job };
    },

    async update(id, input) {
      if (!isUuid(id)) return NOT_FOUND;
      const current = await repo.get(user.id, id);
      if (!current) return NOT_FOUND;
      const parsed = validateJobPatch(input);
      if (!parsed.ok)
        return {
          ok: false,
          kind: "validation",
          error: parsed.error,
          fields: parsed.fields,
        };
      const next = applyJobPatch(current, parsed.value);
      if (!(await repo.update(user.id, next))) return NOT_FOUND;
      return { ok: true, value: next };
    },

    async remove(id) {
      if (!isUuid(id)) return NOT_FOUND;
      return (await repo.delete(user.id, id))
        ? { ok: true, value: undefined }
        : NOT_FOUND;
    },
  };
}

export async function getJobService(user: AuthUser): Promise<JobService> {
  return createJobService(await getJobRepository(user), user);
}
