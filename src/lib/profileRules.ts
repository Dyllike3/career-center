/**
 * Field rules shared by the browser (src/lib/profile.ts) and the server
 * validator (src/lib/profileInput.ts). Keeping the limits and messages in one
 * place stops the client from accepting input the server will reject, which
 * would block every later whole-profile save (live QA finding PROF-1).
 */

export const PROFILE_LIMITS = {
  maxSkills: 200,
  maxEvidencePerSkill: 50,
  maxNameLength: 100,
  maxEvidenceTextLength: 1000,
  maxUrlLength: 2000,
} as const;

export function isHttpUrl(value: string): boolean {
  // new URL() alone accepts "http:evil.com"; require "//" so the app and the
  // database check (url ~* '^https?://') agree.
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/** Error for a skill name (already trimmed), or null when it is acceptable. */
export function skillNameError(name: string): string | null {
  if (name === "") return "Skill name is required.";
  if (name.length > PROFILE_LIMITS.maxNameLength) {
    return `Skill name must be at most ${PROFILE_LIMITS.maxNameLength} characters.`;
  }
  return null;
}

/** Error for an evidence description (already trimmed), or null. */
export function evidenceTextError(text: string): string | null {
  if (text === "") return "Evidence description is required.";
  if (text.length > PROFILE_LIMITS.maxEvidenceTextLength) {
    return `Evidence description must be at most ${PROFILE_LIMITS.maxEvidenceTextLength} characters.`;
  }
  return null;
}

/** Error for an optional evidence link (already trimmed; "" means no link), or null. */
export function evidenceUrlError(url: string): string | null {
  if (url === "") return null;
  if (url.length > PROFILE_LIMITS.maxUrlLength) {
    return `Link must be at most ${PROFILE_LIMITS.maxUrlLength} characters.`;
  }
  if (!isHttpUrl(url)) return "Link must start with http:// or https://.";
  return null;
}

/** Error when a profile already holding `count` skills would get one more, or null. */
export function skillCountError(count: number): string | null {
  return count > PROFILE_LIMITS.maxSkills
    ? `A profile can have at most ${PROFILE_LIMITS.maxSkills} skills.`
    : null;
}

/** Error when a skill would hold `count` evidence items, or null. */
export function evidenceCountError(count: number): string | null {
  return count > PROFILE_LIMITS.maxEvidencePerSkill
    ? `A skill can have at most ${PROFILE_LIMITS.maxEvidencePerSkill} evidence items.`
    : null;
}
