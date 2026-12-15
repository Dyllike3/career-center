/** In-memory backend for development and tests. Never used in production. */
import type { JobRequirement, TargetJob } from "@/lib/contracts";
import type { JobRepository } from "./types";

export class MemoryJobRepository implements JobRepository {
  private readonly byUser = new Map<string, TargetJob[]>();

  private jobs(userId: string): TargetJob[] {
    let jobs = this.byUser.get(userId);
    if (!jobs) this.byUser.set(userId, (jobs = []));
    return jobs;
  }

  async list(userId: string): Promise<TargetJob[]> {
    // Stored oldest first; callers get newest first. Ties keep the later insert first.
    return structuredClone([...this.jobs(userId)].reverse());
  }

  async count(userId: string): Promise<number> {
    return this.jobs(userId).length;
  }

  async get(userId: string, id: string): Promise<TargetJob | null> {
    const job = this.jobs(userId).find((j) => j.id === id);
    return job ? structuredClone(job) : null;
  }

  async create(userId: string, job: TargetJob): Promise<void> {
    this.jobs(userId).push(structuredClone(job));
  }

  async update(userId: string, job: TargetJob): Promise<boolean> {
    const jobs = this.jobs(userId);
    const index = jobs.findIndex((j) => j.id === job.id);
    if (index === -1) return false;
    jobs[index] = structuredClone(job);
    return true;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    const jobs = this.jobs(userId);
    const index = jobs.findIndex((j) => j.id === id);
    if (index === -1) return false;
    jobs.splice(index, 1);
    return true;
  }

  async addRequirements(
    userId: string,
    jobId: string,
    requirements: JobRequirement[],
  ): Promise<boolean> {
    const job = this.jobs(userId).find((j) => j.id === jobId);
    if (!job) return false;
    job.requirements.push(...structuredClone(requirements));
    return true;
  }

  async removeRequirement(userId: string, jobId: string, requirementId: string): Promise<boolean> {
    const job = this.jobs(userId).find((j) => j.id === jobId);
    const index = job ? job.requirements.findIndex((r) => r.id === requirementId) : -1;
    if (!job || index === -1) return false;
    job.requirements.splice(index, 1);
    return true;
  }
}

// Process-global so data survives across route handler module instances in `next dev`.
const globalStore = globalThis as typeof globalThis & {
  __careerCenterMemoryJobs?: MemoryJobRepository;
};

export function getMemoryJobRepository(): MemoryJobRepository {
  globalStore.__careerCenterMemoryJobs ??= new MemoryJobRepository();
  return globalStore.__careerCenterMemoryJobs;
}

export function resetMemoryJobs(): void {
  globalStore.__careerCenterMemoryJobs = new MemoryJobRepository();
}
