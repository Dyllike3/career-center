import type { AuthUser, GapAnalysisResult } from "@/lib/contracts";
import { analyzeJobGaps } from "@/lib/jobGapAnalysis";
import type { Profile } from "@/lib/profile";
import { isUuid } from "@/lib/profileInput";
import { getJobRepository } from "../db/jobs";
import type { JobRepository } from "../db/jobs/types";
import type { JobResult } from "./jobService";
import { getProfileService } from "./profileService";

export interface JobGapAnalysisService {
  /** Compute the analysis on demand (D7). Reads only; nothing is stored. */
  analyze(jobId: string): Promise<JobResult<GapAnalysisResult>>;
}

export interface JobGapAnalysisDeps {
  now: () => string;
}

const defaultDeps: JobGapAnalysisDeps = { now: () => new Date().toISOString() };

/** All reads are scoped to `user`, which must come from the session. */
export function createJobGapAnalysisService(
  jobs: JobRepository,
  profiles: { load(): Promise<Profile> },
  user: AuthUser,
  deps: JobGapAnalysisDeps = defaultDeps,
): JobGapAnalysisService {
  return {
    async analyze(rawId) {
      if (!isUuid(rawId)) return { ok: false, kind: "not_found" };
      const job = await jobs.get(user.id, rawId.toLowerCase());
      if (!job) return { ok: false, kind: "not_found" };
      const profile = await profiles.load();
      return { ok: true, value: analyzeJobGaps(job, profile, deps.now()) };
    },
  };
}

export async function getJobGapAnalysisService(user: AuthUser): Promise<JobGapAnalysisService> {
  return createJobGapAnalysisService(
    await getJobRepository(user),
    await getProfileService(user),
    user,
  );
}
