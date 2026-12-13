/** In-memory backend for development and tests. Never used in production. */
import type { Profile } from "@/lib/profile";
import type { ProfileRepository } from "./types";

export class MemoryProfileRepository implements ProfileRepository {
  private readonly profiles = new Map<string, Profile>();

  async load(userId: string): Promise<Profile> {
    return structuredClone(this.profiles.get(userId) ?? { skills: [] });
  }

  async replace(userId: string, profile: Profile): Promise<void> {
    this.profiles.set(userId, structuredClone(profile));
  }
}

// Process-global so data survives across route handler module instances in
// `next dev` (hot reload re-evaluates modules).
const globalStore = globalThis as typeof globalThis & {
  __careerCenterMemoryProfiles?: MemoryProfileRepository;
};

export function getMemoryProfileRepository(): MemoryProfileRepository {
  globalStore.__careerCenterMemoryProfiles ??= new MemoryProfileRepository();
  return globalStore.__careerCenterMemoryProfiles;
}

export function resetMemoryBackend(): void {
  globalStore.__careerCenterMemoryProfiles = new MemoryProfileRepository();
}
