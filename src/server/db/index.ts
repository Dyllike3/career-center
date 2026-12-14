import type { AuthUser } from "@/lib/contracts";
import { resolveBackend } from "../config";
import { createSupabaseServerClient } from "../supabase/server";
import { getMemoryInterviewRepository, getMemoryProfileRepository } from "./memory";
import { SupabaseProfileRepository } from "./supabase";
import { SupabaseInterviewRepository } from "./supabaseInterview";
import type { InterviewRepository, ProfileRepository } from "./types";

export type { InterviewRepository, ProfileRepository } from "./types";

export async function getProfileRepository(user: AuthUser): Promise<ProfileRepository> {
  if (resolveBackend() === "memory") return getMemoryProfileRepository();
  return new SupabaseProfileRepository(await createSupabaseServerClient(), user.id);
}

export async function getInterviewRepository(user: AuthUser): Promise<InterviewRepository> {
  if (resolveBackend() === "memory") return getMemoryInterviewRepository();
  return new SupabaseInterviewRepository(await createSupabaseServerClient(), user.id);
}
