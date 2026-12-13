import type { AuthUser } from "@/lib/contracts";
import { validateProfileInput, type ValidationResult } from "@/lib/profileInput";
import type { Profile, Result } from "@/lib/profile";
import { getProfileRepository } from "../db";
import type { ProfileRepository } from "../db/types";

export interface ProfileService {
  load(): Promise<Profile>;
  /** Validate untrusted input and replace the whole profile. */
  replace(input: unknown): Promise<ValidationResult<Profile>>;
  /** Apply a pure domain change to the stored profile and save it. */
  update(change: (current: Profile) => Result<Profile>): Promise<Result<Profile>>;
}

/** All operations are scoped to `user`, which must come from the session. */
export function createProfileService(repo: ProfileRepository, user: AuthUser): ProfileService {
  return {
    load: () => repo.load(user.id),
    async replace(input) {
      const result = validateProfileInput(input);
      if (result.ok) await repo.replace(user.id, result.value);
      return result;
    },
    async update(change) {
      const result = change(await repo.load(user.id));
      if (result.ok) await repo.replace(user.id, result.value);
      return result;
    },
  };
}

export async function getProfileService(user: AuthUser): Promise<ProfileService> {
  return createProfileService(await getProfileRepository(user), user);
}
