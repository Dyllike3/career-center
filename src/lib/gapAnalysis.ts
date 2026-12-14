/**
 * Basic career gap analysis (T2). Pure, framework-free.
 *
 * Domain rule: missing information is never a confirmed gap. A requirement
 * with no matching profile skill is Unknown and needs clarification.
 */
import {
  normalizeSkillName,
  type Profile,
  type Result,
  type Skill,
  type SkillStatus,
} from "./profile";

export interface Requirement {
  id: string;
  name: string;
}

export interface TargetRole {
  name: string;
  requirements: Requirement[];
}

/** Result categories share the profile's status vocabulary. */
export type GapCategory = SkillStatus;

export const CATEGORY_ORDER: readonly GapCategory[] = [
  "demonstrated",
  "self-reported",
  "confirmed-gap",
  "unknown",
];

export interface ClassifiedRequirement {
  requirement: Requirement;
  category: GapCategory;
  /** The profile skill with the same normalized name, if any. */
  match?: Skill;
  /** Set when the user should add information about this requirement. */
  clarification?: string;
}

export interface GapAnalysis {
  items: ClassifiedRequirement[];
  counts: Record<GapCategory, number>;
  needsClarification: ClassifiedRequirement[];
}

/**
 * The old key shared by every account in a browser (PRIV-1). Its value cannot
 * be attributed to a user, so it is deleted, never read.
 */
export const LEGACY_TARGET_ROLE_STORAGE_KEY = "career-center:target-role:v1";

/**
 * Browser storage key for one signed-in user's target role. The id comes from
 * the server session (GET /api/me), so accounts sharing a browser never read
 * each other's role. This is still browser-only storage: it does not follow the
 * user to another device.
 */
export function targetRoleStorageKey(userId: string): string {
  return `career-center:target-role:v2:${userId}`;
}

export function emptyTargetRole(): TargetRole {
  return { name: "", requirements: [] };
}

// ---------- Editing ----------

export function setRoleName(role: TargetRole, name: string): TargetRole {
  return { ...role, name };
}

export function addRequirement(
  role: TargetRole,
  name: string,
  id: string,
): Result<TargetRole> {
  const trimmed = name.trim();
  if (trimmed === "") return { ok: false, error: "Enter a required skill." };
  const key = normalizeSkillName(trimmed);
  const dup = role.requirements.find((r) => normalizeSkillName(r.name) === key);
  if (dup) return { ok: false, error: `"${dup.name}" is already a requirement.` };
  return {
    ok: true,
    value: { ...role, requirements: [...role.requirements, { id, name: trimmed }] },
  };
}

export function removeRequirement(role: TargetRole, id: string): TargetRole {
  return { ...role, requirements: role.requirements.filter((r) => r.id !== id) };
}

// ---------- Classification ----------

function categoryFor(match: Skill | undefined): GapCategory {
  if (!match) return "unknown"; // missing from the profile: not a gap
  // Demonstrated requires evidence (T1 rule); without it, it is only a claim.
  if (match.status === "demonstrated" && match.evidence.length === 0) {
    return "self-reported";
  }
  return match.status;
}

function clarificationFor(
  name: string,
  category: GapCategory,
  match: Skill | undefined,
): string | undefined {
  if (category === "unknown") {
    return match
      ? `Your profile lists ${match.name} as not yet assessed. Do you have experience with it? Update its status and add evidence.`
      : `Do you have experience with ${name}? Add it to your profile with evidence.`;
  }
  if (category === "self-reported" && match && match.evidence.length === 0) {
    return `You report ${match.name} but have no evidence yet. Add a project, course, or link that shows it.`;
  }
  return undefined;
}

export function classifyRequirement(
  requirement: Requirement,
  profile: Profile,
): ClassifiedRequirement {
  const key = normalizeSkillName(requirement.name);
  const match = profile.skills.find((s) => normalizeSkillName(s.name) === key);
  const category = categoryFor(match);
  const clarification = clarificationFor(requirement.name, category, match);
  return {
    requirement,
    category,
    ...(match ? { match } : {}),
    ...(clarification ? { clarification } : {}),
  };
}

export function analyzeGaps(role: TargetRole, profile: Profile): GapAnalysis {
  const items = role.requirements.map((r) => classifyRequirement(r, profile));
  const counts: Record<GapCategory, number> = {
    demonstrated: 0,
    "self-reported": 0,
    "confirmed-gap": 0,
    unknown: 0,
  };
  for (const item of items) counts[item.category] += 1;
  return {
    items,
    counts,
    needsClarification: items.filter((i) => i.clarification !== undefined),
  };
}

// ---------- Persistence ----------

/**
 * Parse stored JSON into a TargetRole. Missing, corrupt, or wrongly shaped
 * data yields an empty role; invalid, blank, or duplicate requirements are
 * dropped.
 */
export function parseTargetRole(raw: string | null | undefined): TargetRole {
  if (!raw) return emptyTargetRole();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyTargetRole();
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return emptyTargetRole();
  }
  const d = data as Record<string, unknown>;
  const name = typeof d.name === "string" ? d.name : "";
  const requirements: Requirement[] = [];
  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  if (Array.isArray(d.requirements)) {
    for (const item of d.requirements) {
      if (typeof item !== "object" || item === null) continue;
      const r = item as Record<string, unknown>;
      if (typeof r.id !== "string" || typeof r.name !== "string") continue;
      const trimmed = r.name.trim();
      const key = normalizeSkillName(trimmed);
      if (trimmed === "" || seenNames.has(key) || seenIds.has(r.id)) continue;
      seenNames.add(key);
      seenIds.add(r.id);
      requirements.push({ id: r.id, name: trimmed });
    }
  }
  return { name, requirements };
}

export function serializeTargetRole(role: TargetRole): string {
  return JSON.stringify(role);
}
