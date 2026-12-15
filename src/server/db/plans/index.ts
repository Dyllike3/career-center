import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActionItemStatus, ActionPlan, AuthUser } from "@/lib/contracts";
import { isRecord } from "@/lib/jobAnalysisResponse";
import { readPlans } from "@/lib/planner";
import { resolveBackend } from "../../config";
import { createSupabaseServerClient } from "../../supabase/server";
export interface PlanRepository {
  list(userId: string): Promise<ActionPlan[]>;
  create(userId: string, plan: ActionPlan): Promise<void>;
  updateItem(
    userId: string,
    planId: string,
    itemId: string,
    status: ActionItemStatus,
  ): Promise<boolean>;
}
export class MemoryPlanRepository implements PlanRepository {
  private data = new Map<string, ActionPlan[]>();
  async list(userId: string) {
    return structuredClone(this.data.get(userId) ?? []);
  }
  async create(userId: string, plan: ActionPlan) {
    this.data.set(userId, [structuredClone(plan), ...(this.data.get(userId) ?? [])]);
  }
  async updateItem(userId: string, planId: string, itemId: string, status: ActionItemStatus) {
    const plan = this.data.get(userId)?.find((p) => p.id === planId),
      item = plan?.items.find((i) => i.id === itemId);
    if (!item) return false;
    item.status = status;
    return true;
  }
}
const store = globalThis as typeof globalThis & { __careerPlans?: MemoryPlanRepository };
export function memoryPlans() {
  return (store.__careerPlans ??= new MemoryPlanRepository());
}
export function resetPlans() {
  store.__careerPlans = new MemoryPlanRepository();
}
export class SupabasePlanRepository implements PlanRepository {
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
      .from("action_plans")
      .select(
        "id,target_job_id,hours_per_week,weeks,created_at,action_items(id,title,recommendation_id,estimated_hours,due_date,status,position)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error || !Array.isArray(data)) throw Error("Could not load plans.");
    return readPlans(
      data.map((raw: unknown) => {
        if (!isRecord(raw) || !Array.isArray(raw.action_items)) return null;
        const items = raw.action_items
          .filter(isRecord)
          .sort((a, b) => Number(a.position) - Number(b.position))
          .map((i) => ({
            id: i.id,
            title: i.title,
            estimatedHours: i.estimated_hours,
            status: i.status,
            ...(i.recommendation_id ? { recommendationId: i.recommendation_id } : {}),
            ...(i.due_date ? { dueDate: i.due_date } : {}),
          }));
        if (items.length !== raw.action_items.length) return null;
        return {
          id: raw.id,
          hoursPerWeek: raw.hours_per_week,
          weeks: raw.weeks,
          createdAt: raw.created_at,
          items,
          ...(raw.target_job_id ? { targetJobId: raw.target_job_id } : {}),
        };
      }),
    );
  }
  async create(userId: string, plan: ActionPlan) {
    this.check(userId);
    const { error } = await this.client.rpc("create_action_plan", { p_plan: plan });
    if (error) throw Error("Could not create plan.");
  }
  async updateItem(userId: string, planId: string, itemId: string, status: ActionItemStatus) {
    this.check(userId);
    const { data, error } = await this.client
      .from("action_items")
      .update({ status })
      .eq("user_id", userId)
      .eq("plan_id", planId)
      .eq("id", itemId)
      .select("id");
    if (error) throw Error("Could not update task.");
    return Array.isArray(data) && data.length > 0;
  }
}
export async function getPlanRepository(user: AuthUser): Promise<PlanRepository> {
  return resolveBackend() === "memory"
    ? memoryPlans()
    : new SupabasePlanRepository(await createSupabaseServerClient(), user.id);
}
