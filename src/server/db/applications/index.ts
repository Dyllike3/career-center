import type { SupabaseClient } from "@supabase/supabase-js";
import type { ApplicationRecord, AuthUser } from "@/lib/contracts";
import { isRecord } from "@/lib/jobAnalysisResponse";
import {
  applyApplicationPatch,
  readApplications,
  type ApplicationPatch,
} from "@/lib/applications";
import { resolveBackend } from "../../config";
import { createSupabaseServerClient } from "../../supabase/server";
export interface ApplicationRepository {
  list(userId: string): Promise<ApplicationRecord[]>;
  create(userId: string, record: ApplicationRecord): Promise<void>;
  update(
    userId: string,
    id: string,
    patch: ApplicationPatch,
    now: string,
  ): Promise<ApplicationRecord | null>;
}
export class MemoryApplicationRepository implements ApplicationRepository {
  private data = new Map<string, ApplicationRecord[]>();
  async list(userId: string) {
    return structuredClone(this.data.get(userId) ?? []).sort(
      (a, b) =>
        b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id),
    );
  }
  async create(userId: string, record: ApplicationRecord) {
    this.data.set(userId, [
      structuredClone(record),
      ...(this.data.get(userId) ?? []),
    ]);
  }
  async update(
    userId: string,
    id: string,
    patch: ApplicationPatch,
    now: string,
  ) {
    const rows = this.data.get(userId),
      index = rows?.findIndex((r) => r.id === id) ?? -1;
    if (!rows || index < 0) return null;
    rows[index] = applyApplicationPatch(rows[index], patch, now);
    return structuredClone(rows[index]);
  }
}
const store = globalThis as typeof globalThis & {
  __careerApplications?: MemoryApplicationRepository;
};
export function memoryApplications() {
  return (store.__careerApplications ??= new MemoryApplicationRepository());
}
export function resetApplications() {
  store.__careerApplications = new MemoryApplicationRepository();
}
function columns(r: ApplicationRecord) {
  return {
    company: r.company,
    role: r.role,
    stage: r.stage,
    applied_on: r.appliedOn ?? null,
    notes: r.notes ?? null,
    target_job_id: r.targetJobId ?? null,
    updated_at: r.updatedAt,
  };
}
export class SupabaseApplicationRepository implements ApplicationRepository {
  constructor(
    private client: SupabaseClient,
    private owner: string,
  ) {}
  private check(userId: string) {
    if (userId !== this.owner) throw Error("Session mismatch.");
  }
  async list(userId: string) {
    this.check(userId);
    const { data, error } = await this.client
      .from("applications")
      .select("id,company,role,stage,applied_on,notes,target_job_id,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .order("id");
    if (error || !Array.isArray(data))
      throw Error("Could not load applications.");
    return readApplications(
      data.map((r: unknown) => {
        if (!isRecord(r)) return null;
        return {
          id: r.id,
          company: r.company,
          role: r.role,
          stage: r.stage,
          updatedAt: r.updated_at,
          ...(r.applied_on ? { appliedOn: r.applied_on } : {}),
          ...(r.notes ? { notes: r.notes } : {}),
          ...(r.target_job_id ? { targetJobId: r.target_job_id } : {}),
        };
      }),
    );
  }
  async create(userId: string, record: ApplicationRecord) {
    this.check(userId);
    const { error } = await this.client
      .from("applications")
      .insert({ id: record.id, user_id: userId, ...columns(record) });
    if (error) throw Error("Could not save application.");
  }
  async update(
    userId: string,
    id: string,
    patch: ApplicationPatch,
    now: string,
  ) {
    this.check(userId);
    const changes: Record<string, unknown> = { updated_at: now };
    const keys = {
      company: "company",
      role: "role",
      stage: "stage",
      notes: "notes",
      appliedOn: "applied_on",
      targetJobId: "target_job_id",
    } as const;
    for (const key of Object.keys(keys) as (keyof typeof keys)[])
      if (patch[key] !== undefined) changes[keys[key]] = patch[key];
    const { data, error } = await this.client
      .from("applications")
      .update(changes)
      .eq("user_id", userId)
      .eq("id", id)
      .select(
        "id,company,role,stage,applied_on,notes,target_job_id,updated_at",
      );
    if (error || !Array.isArray(data))
      throw Error("Could not update application.");
    if (!data.length) return null;
    const r: unknown = data[0];
    if (!isRecord(r)) throw Error("Invalid stored application.");
    return readApplications([
      {
        id: r.id,
        company: r.company,
        role: r.role,
        stage: r.stage,
        updatedAt: r.updated_at,
        ...(r.applied_on ? { appliedOn: r.applied_on } : {}),
        ...(r.notes ? { notes: r.notes } : {}),
        ...(r.target_job_id ? { targetJobId: r.target_job_id } : {}),
      },
    ])[0];
  }
}
export async function getApplicationRepository(
  user: AuthUser,
): Promise<ApplicationRepository> {
  return resolveBackend() === "memory"
    ? memoryApplications()
    : new SupabaseApplicationRepository(
        await createSupabaseServerClient(),
        user.id,
      );
}
