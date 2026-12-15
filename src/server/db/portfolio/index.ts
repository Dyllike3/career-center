import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthUser, CareerRecommendation, Project } from "@/lib/contracts";
import { isRecord } from "@/lib/jobAnalysisResponse";
import { readRecommendations } from "@/lib/portfolio";
import { isUuid } from "@/lib/profileInput";
import { resolveBackend } from "../../config";
import { createSupabaseServerClient } from "../../supabase/server";
export interface PortfolioRepository {
  list(userId: string): Promise<CareerRecommendation[]>;
  projects(userId: string): Promise<Project[]>;
  save(userId: string, items: CareerRecommendation[]): Promise<void>;
}
export class MemoryPortfolioRepository implements PortfolioRepository {
  private saved = new Map<string, CareerRecommendation[]>();
  private sources = new Map<string, Project[]>();
  async list(userId: string) {
    return structuredClone(this.saved.get(userId) ?? []);
  }
  async projects(userId: string) {
    return structuredClone(this.sources.get(userId) ?? []);
  }
  /** Test/dev adapter for the project source owned by Partner A; no profile mutation. */
  seedProjects(userId: string, projects: Project[]) {
    this.sources.set(userId, structuredClone(projects));
  }
  async save(userId: string, items: CareerRecommendation[]) {
    const existing = await this.list(userId);
    this.saved.set(
      userId,
      structuredClone([...existing, ...items.filter((i) => !existing.some((e) => e.id === i.id))]),
    );
  }
}
const store = globalThis as typeof globalThis & { __careerPortfolio?: MemoryPortfolioRepository };
export function memoryPortfolio() {
  return (store.__careerPortfolio ??= new MemoryPortfolioRepository());
}
export function resetPortfolio() {
  store.__careerPortfolio = new MemoryPortfolioRepository();
}
export class SupabasePortfolioRepository implements PortfolioRepository {
  constructor(
    private client: SupabaseClient,
    private owner: string,
  ) {}
  private check(userId: string) {
    if (userId !== this.owner) throw new Error("Session mismatch.");
  }
  async list(userId: string) {
    this.check(userId);
    const { data, error } = await this.client
      .from("recommendations")
      .select("id,kind,title,rationale,skill_names,project_id,estimated_hours")
      .eq("user_id", userId)
      .order("created_at");
    if (error) throw new Error("Could not load recommendations.");
    const rows: unknown = data;
    if (!Array.isArray(rows)) throw new Error("Invalid stored recommendations.");
    return readRecommendations(
      rows.map((r: unknown) => {
        if (!isRecord(r)) return null;
        return {
          id: r.id,
          kind: r.kind,
          title: r.title,
          rationale: r.rationale,
          skillNames: r.skill_names,
          ...(r.project_id ? { projectId: r.project_id } : {}),
          ...(r.estimated_hours != null ? { estimatedHours: r.estimated_hours } : {}),
        };
      }),
    );
  }
  async projects(userId: string): Promise<Project[]> {
    this.check(userId);
    const { data, error } = await this.client
      .from("projects")
      .select("id,name,skill_names")
      .eq("user_id", userId)
      .order("created_at");
    if (error) throw new Error("Could not load project sources.");
    const rows: unknown = data;
    if (!Array.isArray(rows)) throw new Error("Invalid project sources.");
    return rows.map((r: unknown) => {
      if (
        !isRecord(r) ||
        !isUuid(r.id) ||
        typeof r.name !== "string" ||
        !Array.isArray(r.skill_names) ||
        !r.skill_names.every((s: unknown) => typeof s === "string")
      )
        throw new Error("Invalid project source.");
      return { id: r.id, name: r.name, skillNames: r.skill_names };
    });
  }
  async save(userId: string, items: CareerRecommendation[]) {
    this.check(userId);
    const { error } = await this.client.from("recommendations").upsert(
      items.map((i) => ({
        id: i.id,
        user_id: userId,
        kind: i.kind,
        title: i.title,
        rationale: i.rationale,
        skill_names: i.skillNames,
        project_id: i.projectId ?? null,
        estimated_hours: i.estimatedHours ?? null,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw new Error("Could not save recommendations.");
  }
}
export async function getPortfolioRepository(user: AuthUser): Promise<PortfolioRepository> {
  return resolveBackend() === "memory"
    ? memoryPortfolio()
    : new SupabasePortfolioRepository(await createSupabaseServerClient(), user.id);
}
