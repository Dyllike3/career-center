import type { AuthUser } from "@/lib/contracts";
import { buildPlan, validateItemUpdate, validatePlanInput } from "@/lib/planner";
import { isUuid } from "@/lib/profileInput";
import { getPlanRepository, type PlanRepository } from "../db/plans";
import { getPortfolioRepository, type PortfolioRepository } from "../db/portfolio";
import { getJobRepository } from "../db/jobs";
import type { JobRepository } from "../db/jobs/types";
const missing = { ok: false, kind: "not_found" } as const;
export function createPlanService(
  repo: PlanRepository,
  recommendations: PortfolioRepository,
  jobs: JobRepository,
  user: AuthUser,
) {
  async function get(id: string) {
    if (!isUuid(id)) return missing;
    const plan = (await repo.list(user.id)).find((p) => p.id === id.toLowerCase());
    return plan ? ({ ok: true, value: plan } as const) : missing;
  }
  return {
    list: () => repo.list(user.id),
    get,
    async create(raw: unknown) {
      const parsed = validatePlanInput(raw);
      if (!parsed.ok) return { ...parsed, kind: "validation" } as const;
      const input = parsed.value;
      if (input.targetJobId && !(await jobs.get(user.id, input.targetJobId))) return missing;
      const recs = await recommendations.list(user.id),
        selected = input.recommendationIds.map((id) => recs.find((r) => r.id === id));
      if (selected.some((r) => !r)) return missing;
      const plan = buildPlan(
        input,
        selected.filter((r) => r !== undefined),
        {
          id: crypto.randomUUID(),
          now: new Date().toISOString(),
          newId: () => crypto.randomUUID(),
        },
      );
      if (!plan.ok) return { ...plan, kind: "validation" } as const;
      await repo.create(user.id, plan.value);
      return plan;
    },
    async update(id: string, raw: unknown) {
      const plan = await get(id);
      if (!plan.ok) return plan;
      const parsed = validateItemUpdate(raw);
      if (!parsed.ok) return { ...parsed, kind: "validation" } as const;
      if (
        !(await repo.updateItem(user.id, plan.value.id, parsed.value.itemId, parsed.value.status))
      )
        return missing;
      return get(id);
    },
  };
}
export async function getPlanService(user: AuthUser) {
  return createPlanService(
    await getPlanRepository(user),
    await getPortfolioRepository(user),
    await getJobRepository(user),
    user,
  );
}
