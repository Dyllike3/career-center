import type { Profile } from "@/lib/profile";

/** Persistence for one user's Career Profile. userId comes from the session. */
export interface ProfileRepository {
  load(userId: string): Promise<Profile>;
  replace(userId: string, profile: Profile): Promise<void>;
}
