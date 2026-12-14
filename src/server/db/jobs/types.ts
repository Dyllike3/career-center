import type { TargetJob } from "@/lib/contracts";

/**
 * Persistence for one user's target jobs. `userId` always comes from the session.
 * Every method only ever sees that user's rows; a job that belongs to someone else
 * is indistinguishable from one that does not exist.
 */
export interface JobRepository {
  /** All of the user's jobs, newest first. */
  list(userId: string): Promise<TargetJob[]>;
  /** Number of jobs the user has saved (used for the per-user limit). */
  count(userId: string): Promise<number>;
  get(userId: string, id: string): Promise<TargetJob | null>;
  create(userId: string, job: TargetJob): Promise<void>;
  /** Replace the stored job with the same id. Returns false when the user has no such job. */
  update(userId: string, job: TargetJob): Promise<boolean>;
  /** Returns false when the user has no such job. */
  delete(userId: string, id: string): Promise<boolean>;
}
