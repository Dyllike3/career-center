/**
 * Gap analysis of one saved target job against the user's profile. Pure, framework-free.
 *
 * Reuses `classifyRequirement` from the homework logic, so the domain rule holds here too:
 * a requirement with no matching profile skill is Unknown, never a confirmed gap.
 */
import type { GapAnalysisItem, GapAnalysisResult, TargetJob } from "./contracts";
import { classifyRequirement } from "./gapAnalysis";
import type { Profile, SkillStatus } from "./profile";

/** Items that need the user's attention come first. */
const CATEGORY_RANK: Record<SkillStatus, number> = {
  unknown: 0,
  "self-reported": 1,
  "confirmed-gap": 2,
  demonstrated: 3,
};
const IMPORTANCE_RANK = { required: 0, preferred: 1 } as const;

/** Named comparator keeps required-first and clarification-first ordering explicit. */
function compareItems(a: GapAnalysisItem, b: GapAnalysisItem): number {
  return (
    IMPORTANCE_RANK[a.importance] - IMPORTANCE_RANK[b.importance] ||
    CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category]
  );
}

export function analyzeJobGaps(
  job: TargetJob,
  profile: Profile,
  generatedAt: string,
): GapAnalysisResult {
  const counts: Record<SkillStatus, number> = {
    demonstrated: 0,
    "self-reported": 0,
    "confirmed-gap": 0,
    unknown: 0,
  };
  const items: GapAnalysisItem[] = job.requirements.map((requirement) => {
    const classified = classifyRequirement({ id: requirement.id, name: requirement.name }, profile);
    counts[classified.category] += 1;
    return {
      requirementId: requirement.id,
      requirementName: requirement.name,
      importance: requirement.importance,
      category: classified.category,
      ...(classified.match ? { matchedSkillId: classified.match.id } : {}),
      ...(classified.clarification ? { clarification: classified.clarification } : {}),
    };
  });
  // Array.prototype.sort is stable, so equal items keep their saved order.
  items.sort(compareItems);
  return { targetJobId: job.id, items, counts, generatedAt };
}
