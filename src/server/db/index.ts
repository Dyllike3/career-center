import type { ProfileRepository } from "./types";

export type { ProfileRepository } from "./types";

export async function getProfileRepository(): Promise<ProfileRepository> {
  throw new Error("not implemented");
}
