import type { AuthUser } from "@/lib/contracts";
import { proposePortfolio, validatePortfolioSelection } from "@/lib/portfolio";
import { getPortfolioRepository, type PortfolioRepository } from "../db/portfolio";
import { getJobGapAnalysisService, type JobGapAnalysisService } from "./jobGapAnalysisService";
export function createPortfolioService(repo: PortfolioRepository, gaps: JobGapAnalysisService, user: AuthUser) {
  async function proposals(id: string) {
    const gap = await gaps.analyze(id);
    if (!gap.ok) return gap;
    return { ok: true, value: proposePortfolio(gap.value, await repo.projects(user.id)) } as const;
  }
  return {
    list: () => repo.list(user.id), proposals,
    async accept(raw: unknown) {
      const parsed = validatePortfolioSelection(raw);
      if (!parsed.ok) return { ...parsed, kind: "validation" } as const;
      const current = await proposals(parsed.value.targetJobId);
      if (!current.ok) return current;
      const selected = current.value.filter(p => parsed.value.proposalIds.includes(p.id));
      if (selected.length !== parsed.value.proposalIds.length) return { ok: false, kind: "validation", error: "Suggestions changed. Generate them again.", fields: { proposalIds: "Selection is no longer available." } } as const;
      await repo.save(user.id, selected);
      return { ok: true, value: await repo.list(user.id) } as const;
    },
  };
}
export async function getPortfolioService(user: AuthUser) {
  return createPortfolioService(await getPortfolioRepository(user), await getJobGapAnalysisService(user), user);
}
