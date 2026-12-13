import type { AuthUser } from "@/lib/contracts";
import type { ValidationResult } from "@/lib/profileInput";
import type { Profile, Result } from "@/lib/profile";
import type { ProfileRepository } from "../db/types";

export interface ProfileService {
  load(): Promise<Profile>;
  /** Validate untrusted input and replace the whole profile. */
  replace(input: unknown): Promise<ValidationResult<Profile>>;
  /** Apply a pure domain change to the stored profile and save it. */
  update(change: (current: Profile) => Result<Profile>): Promise<Result<Profile>>;
}

export function createProfileService(repo: ProfileRepository, user: AuthUser): ProfileService {
  void [repo, user];
  throw new Error("not implemented");
}

export async function getProfileService(user: AuthUser): Promise<ProfileService> {
  void user;
  throw new Error("not implemented");
}
