/**
 * Supabase implementation of ProfileRepository. RLS restricts every query to
 * auth.uid(); the userId argument is only checked against the session user.
 * UNVERIFIED against a live project as of 2026-12-12 (no credentials).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Evidence, Profile, Skill, SkillStatus } from "@/lib/profile";
import type { ProfileRepository } from "./types";

interface SkillRow {
  id: string;
  name: string;
  status: SkillStatus;
  position: number;
  evidence: { id: string; text: string; url: string | null; position: number }[] | null;
}

export class SupabaseProfileRepository implements ProfileRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly sessionUserId: string,
  ) {}

  private assertSessionUser(userId: string) {
    if (userId !== this.sessionUserId) throw new Error("Repository used for a different user.");
  }

  async load(userId: string): Promise<Profile> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from("skills")
      .select("id, name, status, position, evidence(id, text, url, position)")
      .eq("user_id", userId)
      .order("position", { ascending: true });
    // Only the Postgres error code: messages can contain user data.
    if (error) throw new Error(`Could not load profile (code ${error.code ?? "unknown"})`);
    const skills: Skill[] = ((data ?? []) as SkillRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      status: row.status,
      evidence: [...(row.evidence ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((e): Evidence =>
          e.url ? { id: e.id, text: e.text, url: e.url } : { id: e.id, text: e.text },
        ),
    }));
    return { skills };
  }

  async replace(userId: string, profile: Profile): Promise<void> {
    this.assertSessionUser(userId);
    // replace_profile() runs as the caller (security invoker) and uses auth.uid().
    const { error } = await this.client.rpc("replace_profile", { p_profile: profile });
    if (error) throw new Error(`Could not save profile (code ${error.code ?? "unknown"})`);
  }
}
