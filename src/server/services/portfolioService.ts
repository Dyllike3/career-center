import { projectService } from "./careerHistoryService";
import { createHash } from "node:crypto";
import { isRecord } from "@/lib/jobAnalysisResponse";
import { isUuid } from "@/lib/profileInput";
import type { AuthUser, CareerRecommendation, Project } from "@/lib/contracts";
import { proposePortfolio, validatePortfolioSelection } from "@/lib/portfolio";
import { getPortfolioRepository, type PortfolioRepository } from "../db/portfolio";
import { getJobGapAnalysisService, type JobGapAnalysisService } from "./jobGapAnalysisService";

/** Content identity is isolated from orchestration; the serialized input is unchanged. */
function proposalIdentity(jobId: string, proposal: CareerRecommendation): string {
  const hash = createHash("sha256")
    .update(JSON.stringify({ jobId: jobId, proposal }))
    .digest("hex");
  const id = `${hash.slice(0, 8)}-${hash.slice(8, 12)}-8${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
  return id;
}

export function createPortfolioService(
  repo: PortfolioRepository,
  gaps: JobGapAnalysisService,
  user: AuthUser,
  projectSource: () => Promise<Project[]> = () => repo.projects(user.id),
) {
  async function proposals(id: string) {
    const gap = await gaps.analyze(id);
    if (!gap.ok) return gap;
    return {
      ok: true,
      value: proposePortfolio(gap.value, await projectSource()).map((proposal) => {
        const id = proposalIdentity(gap.value.targetJobId, proposal);
        return { ...proposal, id };
      }),
    } as const;
  }
  return {
    list: () => repo.list(user.id),
    proposals,
    async accept(raw: unknown) {
      if (isRecord(raw) && "targetJobId" in raw && !isUuid(raw.targetJobId))
        return { ok: false, kind: "not_found" } as const;
      const parsed = validatePortfolioSelection(raw);
      if (!parsed.ok) return { ...parsed, kind: "validation" } as const;
      const current = await proposals(parsed.value.targetJobId);
      if (!current.ok) return current;
      const selected = current.value.filter((p) => parsed.value.proposalIds.includes(p.id));
      if (selected.length !== parsed.value.proposalIds.length)
        return {
          ok: false,
          kind: "validation",
          error: "Suggestions changed. Generate them again.",
          fields: { proposalIds: "Selection is no longer available." },
        } as const;
      await repo.save(user.id, selected);
      return { ok: true, value: await repo.list(user.id) } as const;
    },
  };
}
export async function getPortfolioService(user: AuthUser) {
  return createPortfolioService(
    await getPortfolioRepository(user),
    await getJobGapAnalysisService(user),
    user,
    () => projectService.list(user),
  );
}
