import type { AuthUser } from "@/lib/contracts";
import { resolveBackend } from "../../config";
import { createSupabaseServerClient } from "../../supabase/server";
import { getMemoryJobRepository } from "./memory";
import { SupabaseJobRepository } from "./supabase";
import type { JobRepository } from "./types";

export type { JobRepository } from "./types";

export async function getJobRepository(user: AuthUser): Promise<JobRepository> {
  if (resolveBackend() === "memory") return getMemoryJobRepository();
  return new SupabaseJobRepository(await createSupabaseServerClient(), user.id);
}
