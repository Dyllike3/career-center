import type { InterviewAnswer } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";

/** Persistence for one user's Career Profile. userId comes from the session. */
export interface ProfileRepository {
  load(userId: string): Promise<Profile>;
  replace(userId: string, profile: Profile): Promise<void>;
}

/** Persistence for one user's interview answers (T6). userId comes from the session. */
export interface InterviewRepository {
  /** Answers with decision "pending", oldest first. */
  listPending(userId: string): Promise<InterviewAnswer[]>;
  /** The user's answer with this id, or null (also null for another user's id). */
  get(userId: string, id: string): Promise<InterviewAnswer | null>;
  insert(userId: string, answer: Omit<InterviewAnswer, "id" | "createdAt">): Promise<InterviewAnswer>;
  /**
   * Set the decision of a pending answer. Returns the updated answer, or null
   * if it is not this user's or is no longer pending (so a decision is final).
   */
  decide(userId: string, id: string, decision: "accepted" | "rejected"): Promise<InterviewAnswer | null>;
}
