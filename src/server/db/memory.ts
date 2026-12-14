/** In-memory backend for development and tests. Never used in production. */
import type { InterviewAnswer } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import { PendingAnswerExistsError, type InterviewRepository, type ProfileRepository } from "./types";

export class MemoryProfileRepository implements ProfileRepository {
  private readonly profiles = new Map<string, Profile>();

  async load(userId: string): Promise<Profile> {
    return structuredClone(this.profiles.get(userId) ?? { skills: [] });
  }

  async replace(userId: string, profile: Profile): Promise<void> {
    this.profiles.set(userId, structuredClone(profile));
  }
}

export class MemoryInterviewRepository implements InterviewRepository {
  private readonly answers = new Map<string, InterviewAnswer[]>();

  private forUser(userId: string): InterviewAnswer[] {
    let list = this.answers.get(userId);
    if (!list) {
      list = [];
      this.answers.set(userId, list);
    }
    return list;
  }

  async listPending(userId: string): Promise<InterviewAnswer[]> {
    return structuredClone(this.forUser(userId).filter((a) => a.decision === "pending"));
  }

  async get(userId: string, id: string): Promise<InterviewAnswer | null> {
    const found = this.forUser(userId).find((a) => a.id === id);
    return found ? structuredClone(found) : null;
  }

  async insert(userId: string, answer: Omit<InterviewAnswer, "id" | "createdAt">): Promise<InterviewAnswer> {
    if (this.forUser(userId).some((a) => a.skillId === answer.skillId && a.decision === "pending")) {
      throw new PendingAnswerExistsError();
    }
    const stored: InterviewAnswer = { ...structuredClone(answer), id: crypto.randomUUID(), createdAt: new Date().toISOString() };
    this.forUser(userId).push(stored);
    return structuredClone(stored);
  }

  async decide(userId: string, id: string, decision: "accepted" | "rejected"): Promise<InterviewAnswer | null> {
    const found = this.forUser(userId).find((a) => a.id === id);
    if (!found || found.decision !== "pending") return null;
    found.decision = decision;
    found.decidedAt = new Date().toISOString();
    return structuredClone(found);
  }

  async reopen(userId: string, id: string): Promise<boolean> {
    const found = this.forUser(userId).find((a) => a.id === id);
    if (!found || found.decision !== "accepted") return false;
    found.decision = "pending";
    delete found.decidedAt;
    return true;
  }
}

// Process-global so data survives across route handler module instances in
// `next dev` (hot reload re-evaluates modules).
const globalStore = globalThis as typeof globalThis & {
  __careerCenterMemoryProfiles?: MemoryProfileRepository;
  __careerCenterMemoryInterview?: MemoryInterviewRepository;
};

export function getMemoryProfileRepository(): MemoryProfileRepository {
  globalStore.__careerCenterMemoryProfiles ??= new MemoryProfileRepository();
  return globalStore.__careerCenterMemoryProfiles;
}

export function getMemoryInterviewRepository(): MemoryInterviewRepository {
  globalStore.__careerCenterMemoryInterview ??= new MemoryInterviewRepository();
  return globalStore.__careerCenterMemoryInterview;
}

export function resetMemoryBackend(): void {
  globalStore.__careerCenterMemoryProfiles = new MemoryProfileRepository();
  globalStore.__careerCenterMemoryInterview = new MemoryInterviewRepository();
}
