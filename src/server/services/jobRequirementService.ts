import type { AuthUser, JobRequirement, TargetJob } from "@/lib/contracts";
import {
  applyAcceptedRequirements,
  buildRequirementsPrompt,
  REQUIREMENT_LIMITS,
  REQUIREMENTS_SCHEMA,
  validateRequirementAcceptance,
  validateRequirementExtraction,
  type RequirementExtraction,
} from "@/lib/jobRequirements";
import { isUuid } from "@/lib/profileInput";
import { getJobRepository } from "../db/jobs";
import type { JobRepository } from "../db/jobs/types";
import { getLlmClient, type LlmClient } from "../llm";
import type { JobResult } from "./jobService";
import { AiInvalidOutputError } from "./resumeImportService";

export interface JobRequirementService {
  /** Ask the model for proposals and validate them. Saves nothing. Throws AiInvalidOutputError / LlmUnavailableError. */
  propose(jobId: string): Promise<JobResult<RequirementExtraction>>;
  /** Validate the user's selection and save only that. */
  accept(
    jobId: string,
    input: unknown,
  ): Promise<JobResult<{ job: TargetJob; added: JobRequirement[]; skipped: string[] }>>;
  remove(jobId: string, requirementId: string): Promise<JobResult<void>>;
}

export interface JobRequirementServiceDeps {
  newId: () => string;
}

const defaultDeps: JobRequirementServiceDeps = { newId: () => crypto.randomUUID() };
const NOT_FOUND = { ok: false, kind: "not_found" } as const;

/**
 * All operations are scoped to `user`, which must come from the session. The job
 * description is untrusted data: it is wrapped in the prompt, and the model's answer is
 * validated against it before the client ever sees it.
 */
export function createJobRequirementService(
  repo: JobRepository,
  llm: LlmClient,
  user: AuthUser,
  deps: JobRequirementServiceDeps = defaultDeps,
): JobRequirementService {
  async function ownJob(rawId: string): Promise<TargetJob | null> {
    if (!isUuid(rawId)) return null;
    return repo.get(user.id, rawId.toLowerCase());
  }

  return {
    async propose(rawId) {
      const job = await ownJob(rawId);
      if (!job) return NOT_FOUND;
      if (!job.description) {
        const message = "Add a job description first, then find its requirements.";
        return { ok: false, kind: "validation", error: message, fields: { description: message } };
      }
      const prompt = buildRequirementsPrompt({
        title: job.title,
        company: job.company,
        description: job.description,
      });
      const raw = await llm.completeJson({
        task: "jd-extraction",
        ...prompt,
        schema: REQUIREMENTS_SCHEMA,
        document: job.description,
        maxTokens: 4000,
      });
      const result = validateRequirementExtraction(raw, job.description, job.requirements);
      if (!result.ok) throw new AiInvalidOutputError(result.error);
      return { ok: true, value: result.value };
    },

    async accept(rawId, input) {
      const job = await ownJob(rawId);
      if (!job) return NOT_FOUND;
      const parsed = validateRequirementAcceptance(input, job.description ?? "");
      if (!parsed.ok) {
        return { ok: false, kind: "validation", error: parsed.error, fields: parsed.fields };
      }
      const applied = applyAcceptedRequirements(job.requirements, parsed.value, deps.newId);
      if (applied.requirements.length > REQUIREMENT_LIMITS.maxPerJob) {
        return {
          ok: false,
          kind: "limit",
          error: `A job can hold at most ${REQUIREMENT_LIMITS.maxPerJob} requirements. Remove some first.`,
        };
      }
      if (applied.added.length > 0) {
        if (!(await repo.addRequirements(user.id, job.id, applied.added))) return NOT_FOUND;
      }
      return {
        ok: true,
        value: {
          job: { ...job, requirements: applied.requirements },
          added: applied.added,
          skipped: applied.skipped,
        },
      };
    },

    async remove(rawJobId, rawRequirementId) {
      if (!isUuid(rawJobId) || !isUuid(rawRequirementId)) return NOT_FOUND;
      const removed = await repo.removeRequirement(
        user.id,
        rawJobId.toLowerCase(),
        rawRequirementId.toLowerCase(),
      );
      return removed ? { ok: true, value: undefined } : NOT_FOUND;
    },
  };
}

export async function getJobRequirementService(user: AuthUser): Promise<JobRequirementService> {
  return createJobRequirementService(await getJobRepository(user), getLlmClient(), user);
}
