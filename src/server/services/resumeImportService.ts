import type { AuthUser } from "@/lib/contracts";
import {
  applyAcceptedSkills,
  buildExtractionPrompt,
  EXTRACTION_SCHEMA,
  validateExtraction,
  type AcceptedSkill,
  type ResumeExtraction,
} from "@/lib/resumeImport";
import type { Profile } from "@/lib/profile";
import { PROFILE_LIMITS } from "@/lib/profileInput";
import { getLlmClient } from "../llm";
import { getProfileService } from "./profileService";

export class AiInvalidOutputError extends Error {}

/** The accepted skills cannot be saved (e.g. the profile would exceed its limits). Nothing was saved. */
export class AcceptRejectedError extends Error {}

/** Ask the model for proposals and validate them. Saves nothing. */
export async function extractResumeSkills(user: AuthUser, text: string): Promise<ResumeExtraction> {
  const profile = await (await getProfileService(user)).load();
  const prompt = buildExtractionPrompt(text);
  const raw = await getLlmClient().completeJson({
    task: "resume-extraction",
    ...prompt,
    schema: EXTRACTION_SCHEMA,
    document: text,
    maxTokens: 16000,
  });
  const result = validateExtraction(raw, text, profile);
  if (!result.ok) throw new AiInvalidOutputError(result.error);
  return result.value;
}

/** Save only the skills the user selected; existing skills are never overwritten. */
export async function acceptResumeSkills(
  user: AuthUser,
  accepted: AcceptedSkill[],
): Promise<{ profile: Profile; added: string[]; skipped: string[] }> {
  let applied: ReturnType<typeof applyAcceptedSkills> | undefined;
  const result = await (await getProfileService(user)).update((current) => {
    applied = applyAcceptedSkills(current, accepted, () => crypto.randomUUID());
    if (applied.profile.skills.length > PROFILE_LIMITS.maxSkills) {
      return {
        ok: false,
        error: `Your profile can hold at most ${PROFILE_LIMITS.maxSkills} skills. Select fewer skills or remove some first.`,
      };
    }
    return { ok: true, value: applied.profile };
  });
  if (!result.ok) throw new AcceptRejectedError(result.error);
  if (!applied) throw new Error("Profile update did not run.");
  return { profile: result.value, added: applied.added, skipped: applied.skipped };
}
