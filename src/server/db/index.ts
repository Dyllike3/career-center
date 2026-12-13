import type { AuthUser } from "@/lib/contracts";
import { resolveBackend } from "../config";
import { createSupabaseServerClient } from "../supabase/server";
import { getMemoryProfileRepository } from "./memory";
import { SupabaseProfileRepository } from "./supabase";
import type { ProfileRepository } from "./types";

export type { ProfileRepository } from "./types";

export async function getProfileRepository(user: AuthUser): Promise<ProfileRepository> {
  if (resolveBackend() === "memory") return getMemoryProfileRepository();
  return new SupabaseProfileRepository(await createSupabaseServerClient(), user.id);
}
