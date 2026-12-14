/** In-memory backend for development and tests. Never used in production. */
import type { Experience, InterviewAnswer, Project } from "@/lib/contracts";
import type { Profile } from "@/lib/profile";
import {
  PendingAnswerExistsError,
  type InterviewRepository,
  type ProfileRepository,
  type RecordRepository,
} from "./types";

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

  async insert(
    userId: string,
    answer: Omit<InterviewAnswer, "id" | "createdAt">,
  ): Promise<InterviewAnswer> {
    if (
      this.forUser(userId).some((a) => a.skillId === answer.skillId && a.decision === "pending")
    ) {
      throw new PendingAnswerExistsError();
    }
    const stored: InterviewAnswer = {
      ...structuredClone(answer),
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.forUser(userId).push(stored);
    return structuredClone(stored);
  }

  async decide(
    userId: string,
    id: string,
    decision: "accepted" | "rejected",
  ): Promise<InterviewAnswer | null> {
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

export class MemoryRecordRepository<T extends { id: string }> implements RecordRepository<T> {
  private readonly records = new Map<string, T[]>();

  private forUser(userId: string): T[] {
    let list = this.records.get(userId);
    if (!list) {
      list = [];
      this.records.set(userId, list);
    }
    return list;
  }

  async list(userId: string): Promise<T[]> {
    return structuredClone(this.forUser(userId));
  }

  async insert(userId: string, record: T): Promise<void> {
    this.forUser(userId).push(structuredClone(record));
  }

  async update(userId: string, record: T): Promise<boolean> {
    const list = this.forUser(userId);
    const i = list.findIndex((r) => r.id === record.id);
    if (i < 0) return false;
    list[i] = structuredClone(record);
    return true;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    const list = this.forUser(userId);
    const i = list.findIndex((r) => r.id === id);
    if (i < 0) return false;
    list.splice(i, 1);
    return true;
  }
}

// Process-global so data survives across route handler module instances in
// `next dev` (hot reload re-evaluates modules).
const globalStore = globalThis as typeof globalThis & {
  __careerCenterMemoryProfiles?: MemoryProfileRepository;
  __careerCenterMemoryInterview?: MemoryInterviewRepository;
  __careerCenterMemoryExperiences?: MemoryRecordRepository<Experience>;
  __careerCenterMemoryProjects?: MemoryRecordRepository<Project>;
};

export function getMemoryProfileRepository(): MemoryProfileRepository {
  globalStore.__careerCenterMemoryProfiles ??= new MemoryProfileRepository();
  return globalStore.__careerCenterMemoryProfiles;
}

export function getMemoryInterviewRepository(): MemoryInterviewRepository {
  globalStore.__careerCenterMemoryInterview ??= new MemoryInterviewRepository();
  return globalStore.__careerCenterMemoryInterview;
}

export function getMemoryExperienceRepository(): MemoryRecordRepository<Experience> {
  globalStore.__careerCenterMemoryExperiences ??= new MemoryRecordRepository<Experience>();
  return globalStore.__careerCenterMemoryExperiences;
}

export function getMemoryProjectRepository(): MemoryRecordRepository<Project> {
  globalStore.__careerCenterMemoryProjects ??= new MemoryRecordRepository<Project>();
  return globalStore.__careerCenterMemoryProjects;
}

export function resetMemoryBackend(): void {
  globalStore.__careerCenterMemoryExperiences = new MemoryRecordRepository<Experience>();
  globalStore.__careerCenterMemoryProjects = new MemoryRecordRepository<Project>();
  globalStore.__careerCenterMemoryProfiles = new MemoryProfileRepository();
  globalStore.__careerCenterMemoryInterview = new MemoryInterviewRepository();
}
