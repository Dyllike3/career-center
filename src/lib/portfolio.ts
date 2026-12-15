import type {
  CareerRecommendation,
  GapAnalysisResult,
  Project,
  RecommendationKind,
} from "./contracts";
import { isRecord } from "./jobAnalysisResponse";
import { normalizeSkillName } from "./profile";
import { isUuid, type ValidationResult } from "./profileInput";

export function proposePortfolio(
  gap: GapAnalysisResult,
  projects: Project[],
): CareerRecommendation[] {
  return gap.items
    .filter((i) => i.category !== "demonstrated")
    .map((item) => {
      const project = projects.find((p) =>
        p.skillNames.some(
          (s) => normalizeSkillName(s) === normalizeSkillName(item.requirementName),
        ),
      );
      const uncertain = item.category !== "confirmed-gap";
      return {
        id: item.requirementId,
        kind: uncertain ? "add-evidence" : project ? "improve-project" : "new-project",
        title: uncertain
          ? `Clarify evidence for ${item.requirementName}`
          : project
            ? `Improve ${project.name} with ${item.requirementName}`
            : `Build a small ${item.requirementName} project`,
        rationale: uncertain
          ? `${item.requirementName} is ${item.category}; this is not a confirmed gap. Review your experience and add evidence if available.`
          : `You explicitly confirmed a gap in ${item.requirementName}, a ${item.importance} requirement. ${project ? "Improve an existing project before starting another." : "Use a focused project to practice and record what you learn."}`,
        skillNames: [item.requirementName],
        ...(!uncertain && project ? { projectId: project.id } : {}),
        estimatedHours: uncertain ? 2 : project ? 6 : 10,
      };
    });
}
export interface PortfolioSelection {
  targetJobId: string;
  proposalIds: string[];
}
export function validatePortfolioSelection(raw: unknown): ValidationResult<PortfolioSelection> {
  if (
    !isRecord(raw) ||
    !isUuid(raw.targetJobId) ||
    !Array.isArray(raw.proposalIds) ||
    raw.proposalIds.length < 1 ||
    raw.proposalIds.length > 50 ||
    !raw.proposalIds.every(isUuid)
  ) {
    return {
      ok: false,
      error: "Choose a job and 1–50 suggestions.",
      fields: { proposalIds: "Select valid suggestions." },
    };
  }
  const ids = raw.proposalIds.map((id) => id.toLowerCase());
  if (new Set(ids).size !== ids.length)
    return {
      ok: false,
      error: "Duplicate selection.",
      fields: { proposalIds: "Select each suggestion once." },
    };
  return { ok: true, value: { targetJobId: raw.targetJobId.toLowerCase(), proposalIds: ids } };
}
const kinds: RecommendationKind[] = ["improve-project", "new-project", "learn", "add-evidence"];
export function isRecommendation(raw: unknown): raw is CareerRecommendation {
  return (
    isRecord(raw) &&
    isUuid(raw.id) &&
    typeof raw.kind === "string" &&
    kinds.includes(raw.kind as RecommendationKind) &&
    typeof raw.title === "string" &&
    raw.title.length > 0 &&
    raw.title.length <= 500 &&
    typeof raw.rationale === "string" &&
    raw.rationale.length > 0 &&
    raw.rationale.length <= 2000 &&
    Array.isArray(raw.skillNames) &&
    raw.skillNames.length > 0 &&
    raw.skillNames.length <= 50 &&
    raw.skillNames.every((s) => typeof s === "string" && s.length > 0 && s.length <= 100) &&
    (raw.projectId === undefined || isUuid(raw.projectId)) &&
    (raw.kind !== "improve-project" || isUuid(raw.projectId)) &&
    (raw.estimatedHours === undefined ||
      (typeof raw.estimatedHours === "number" &&
        Number.isFinite(raw.estimatedHours) &&
        raw.estimatedHours > 0 &&
        raw.estimatedHours <= 200))
  );
}
export function readRecommendations(raw: unknown): CareerRecommendation[] {
  if (!Array.isArray(raw) || !raw.every(isRecommendation))
    throw new Error("Invalid recommendations response.");
  return raw;
}
