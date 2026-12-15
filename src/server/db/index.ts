import type { AuthUser, Experience, Project } from "@/lib/contracts";
import { resolveBackend } from "../config";
import { createSupabaseServerClient } from "../supabase/server";
import {
  getMemoryExperienceRepository,
  getMemoryInterviewRepository,
  getMemoryProfileRepository,
  getMemoryProjectRepository,
} from "./memory";
import { SupabaseProfileRepository } from "./supabase";
import { EXPERIENCE_MAPPING, PROJECT_MAPPING, SupabaseRecordRepository } from "./supabaseHistory";
import { SupabaseInterviewRepository } from "./supabaseInterview";
import type { InterviewRepository, ProfileRepository, RecordRepository } from "./types";

export type { InterviewRepository, ProfileRepository, RecordRepository } from "./types";

export async function getProfileRepository(user: AuthUser): Promise<ProfileRepository> {
  if (resolveBackend() === "memory") return getMemoryProfileRepository();
  return new SupabaseProfileRepository(await createSupabaseServerClient(), user.id);
}

export async function getInterviewRepository(user: AuthUser): Promise<InterviewRepository> {
  if (resolveBackend() === "memory") return getMemoryInterviewRepository();
  return new SupabaseInterviewRepository(await createSupabaseServerClient(), user.id);
}

export async function getExperienceRepository(
  user: AuthUser,
): Promise<RecordRepository<Experience>> {
  if (resolveBackend() === "memory") return getMemoryExperienceRepository();
  return new SupabaseRecordRepository(
    await createSupabaseServerClient(),
    user.id,
    EXPERIENCE_MAPPING,
  );
}

export async function getProjectRepository(user: AuthUser): Promise<RecordRepository<Project>> {
  if (resolveBackend() === "memory") return getMemoryProjectRepository();
  return new SupabaseRecordRepository(await createSupabaseServerClient(), user.id, PROJECT_MAPPING);
}
