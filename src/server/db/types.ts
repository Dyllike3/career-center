import type { InterviewAnswer } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";

/** Persistence for one user's Career Profile. userId comes from the session. */
export interface ProfileRepository {
  load(userId: string): Promise<Profile>;
  replace(userId: string, profile: Profile): Promise<void>;
}

/** The skill already has a pending answer (at most one per skill and user). */
export class PendingAnswerExistsError extends Error {}

/** Persistence for one user's interview answers (T6). userId comes from the session. */
export interface InterviewRepository {
  /** Answers with decision "pending", oldest first. */
  listPending(userId: string): Promise<InterviewAnswer[]>;
  /** The user's answer with this id, or null (also null for another user's id). */
  get(userId: string, id: string): Promise<InterviewAnswer | null>;
  /** Throws PendingAnswerExistsError if the skill already has a pending answer. */
  insert(
    userId: string,
    answer: Omit<InterviewAnswer, "id" | "createdAt">,
  ): Promise<InterviewAnswer>;
  /**
   * Set the decision of a pending answer. Returns the updated answer, or null
   * if it is not this user's or is no longer pending (so a decision is final).
   */
  decide(
    userId: string,
    id: string,
    decision: "accepted" | "rejected",
  ): Promise<InterviewAnswer | null>;
  /** Undo a claim: set an accepted answer back to pending (used when applying it failed). */
  reopen(userId: string, id: string): Promise<boolean>;
}

/**
 * Persistence for one user's experiences or projects (T7). Records carry a
 * server-generated id; every method is scoped to userId from the session.
 */
export interface RecordRepository<T extends { id: string }> {
  /** The user's records, oldest first. */
  list(userId: string): Promise<T[]>;
  insert(userId: string, record: T): Promise<void>;
  /** Replace a record. False if it does not exist for this user. */
  update(userId: string, record: T): Promise<boolean>;
  /** False if it does not exist for this user. */
  remove(userId: string, id: string): Promise<boolean>;
}
