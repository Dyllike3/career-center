/**
 * Career Profile domain model (T1). Pure, framework-free; reused by T2.
 *
 * Domain rule: missing evidence is not missing ability. Nothing here ever
 * infers `confirmed-gap`; only an explicit user choice sets it.
 */

import {
  evidenceCountError,
  evidenceTextError,
  evidenceUrlError,
  skillCountError,
  skillNameError,
} from "./profileRules";

export const SKILL_STATUSES = [
  "demonstrated",
  "self-reported",
  "confirmed-gap",
  "unknown",
] as const;

export type SkillStatus = (typeof SKILL_STATUSES)[number];

export const STATUS_LABELS: Record<SkillStatus, string> = {
  demonstrated: "Demonstrated",
  "self-reported": "Self-reported",
  "confirmed-gap": "Confirmed gap",
  unknown: "Unknown",
};

export interface Evidence {
  id: string;
  text: string;
  url?: string;
}

export interface Skill {
  id: string;
  name: string;
  status: SkillStatus;
  evidence: Evidence[];
}

export interface Profile {
  skills: Skill[];
}

/** Status a skill falls back to when it loses its last piece of evidence. */
export const STATUS_WITHOUT_EVIDENCE: SkillStatus = "self-reported";

export const STORAGE_KEY = "career-center:profile:v1";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export function emptyProfile(): Profile {
  return { skills: [] };
}

export function isSkillStatus(value: unknown): value is SkillStatus {
  return (
    typeof value === "string" &&
    (SKILL_STATUSES as readonly string[]).includes(value)
  );
}

export function normalizeSkillName(name: string): string {
  return name.trim().toLowerCase();
}

export function findDuplicate(
  profile: Profile,
  name: string,
  excludeId?: string,
): Skill | undefined {
  const key = normalizeSkillName(name);
  return profile.skills.find(
    (s) => s.id !== excludeId && normalizeSkillName(s.name) === key,
  );
}

function validateSkill(
  profile: Profile,
  name: string,
  status: SkillStatus,
  evidenceCount: number,
  excludeId?: string,
): string | null {
  const nameError = skillNameError(name.trim());
  if (nameError) return nameError;
  if (!isSkillStatus(status)) return "Choose a valid status.";
  const dup = findDuplicate(profile, name, excludeId);
  if (dup) return `"${dup.name}" is already in your profile.`;
  if (status === "demonstrated" && evidenceCount === 0) {
    return "A skill can only be Demonstrated once it has at least one evidence item.";
  }
  return null;
}

export function addSkill(
  profile: Profile,
  input: { name: string; status: SkillStatus },
  id: string,
): Result<Profile> {
  const error =
    skillCountError(profile.skills.length + 1) ??
    validateSkill(profile, input.name, input.status, 0);
  if (error) return { ok: false, error };
  const skill: Skill = {
    id,
    name: input.name.trim(),
    status: input.status,
    evidence: [],
  };
  return { ok: true, value: { skills: [...profile.skills, skill] } };
}

export function updateSkill(
  profile: Profile,
  skillId: string,
  input: { name: string; status: SkillStatus },
): Result<Profile> {
  const skill = profile.skills.find((s) => s.id === skillId);
  if (!skill) return { ok: false, error: "Skill not found." };
  const error = validateSkill(
    profile,
    input.name,
    input.status,
    skill.evidence.length,
    skillId,
  );
  if (error) return { ok: false, error };
  return {
    ok: true,
    value: {
      skills: profile.skills.map((s) =>
        s.id === skillId
          ? { ...s, name: input.name.trim(), status: input.status }
          : s,
      ),
    },
  };
}

export function removeSkill(profile: Profile, skillId: string): Profile {
  return { skills: profile.skills.filter((s) => s.id !== skillId) };
}

export function addEvidence(
  profile: Profile,
  skillId: string,
  input: { text: string; url?: string },
  id: string,
): Result<Profile> {
  const skill = profile.skills.find((s) => s.id === skillId);
  if (!skill) return { ok: false, error: "Skill not found." };
  const text = input.text.trim();
  const url = input.url?.trim() ?? "";
  const error =
    evidenceCountError(skill.evidence.length + 1) ??
    evidenceTextError(text) ??
    evidenceUrlError(url);
  if (error) return { ok: false, error };
  const evidence: Evidence = url ? { id, text, url } : { id, text };
  return {
    ok: true,
    value: {
      skills: profile.skills.map((s) =>
        s.id === skillId ? { ...s, evidence: [...s.evidence, evidence] } : s,
      ),
    },
  };
}

export interface RemoveEvidenceResult {
  profile: Profile;
  /** Set when removal forced a status change (e.g. last evidence removed). */
  downgradedFrom?: SkillStatus;
}

export function removeEvidence(
  profile: Profile,
  skillId: string,
  evidenceId: string,
): RemoveEvidenceResult {
  let downgradedFrom: SkillStatus | undefined;
  const skills = profile.skills.map((s) => {
    if (s.id !== skillId) return s;
    const evidence = s.evidence.filter((e) => e.id !== evidenceId);
    if (evidence.length === 0 && s.status === "demonstrated") {
      downgradedFrom = s.status;
      return { ...s, evidence, status: STATUS_WITHOUT_EVIDENCE };
    }
    return { ...s, evidence };
  });
  return { profile: { skills }, downgradedFrom };
}

// ---------- Persistence ----------

function parseEvidence(raw: unknown): Evidence | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.text !== "string") return null;
  if (r.text.trim() === "") return null;
  const url = typeof r.url === "string" && r.url.trim() !== "" ? r.url : undefined;
  return url ? { id: r.id, text: r.text, url } : { id: r.id, text: r.text };
}

function parseSkill(raw: unknown): Skill | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== "string" || typeof r.name !== "string") return null;
  if (r.name.trim() === "") return null;
  const evidence = Array.isArray(r.evidence)
    ? r.evidence.map(parseEvidence).filter((e): e is Evidence => e !== null)
    : [];
  // Unrecognized status means we don't know — never assume a gap.
  let status: SkillStatus = isSkillStatus(r.status) ? r.status : "unknown";
  if (status === "demonstrated" && evidence.length === 0) {
    status = STATUS_WITHOUT_EVIDENCE;
  }
  return { id: r.id, name: r.name.trim(), status, evidence };
}

/**
 * Parse stored JSON into a Profile. Missing, corrupt, or wrongly shaped data
 * yields an empty profile; individual invalid or duplicate skills are dropped.
 */
export function parseProfile(raw: string | null | undefined): Profile {
  if (!raw) return emptyProfile();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyProfile();
  }
  if (typeof data !== "object" || data === null) return emptyProfile();
  const skillsRaw = (data as Record<string, unknown>).skills;
  if (!Array.isArray(skillsRaw)) return emptyProfile();

  const skills: Skill[] = [];
  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  for (const item of skillsRaw) {
    const skill = parseSkill(item);
    if (!skill) continue;
    const key = normalizeSkillName(skill.name);
    if (seenNames.has(key) || seenIds.has(skill.id)) continue;
    seenNames.add(key);
    seenIds.add(skill.id);
    skills.push(skill);
  }
  return { skills };
}

export function serializeProfile(profile: Profile): string {
  return JSON.stringify(profile);
}
