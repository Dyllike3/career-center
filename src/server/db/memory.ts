/** In-memory backend for development and tests. Never used in production. */
import type { Profile } from "@/lib/profile";
import type { ProfileRepository } from "./types";

export class MemoryProfileRepository implements ProfileRepository {
  async load(userId: string): Promise<Profile> {
    void userId;
    throw new Error("not implemented");
  }
  async replace(userId: string, profile: Profile): Promise<void> {
    void userId;
    void profile;
    throw new Error("not implemented");
  }
}

export function getMemoryProfileRepository(): MemoryProfileRepository {
  throw new Error("not implemented");
}

export function resetMemoryBackend(): void {
  throw new Error("not implemented");
}
