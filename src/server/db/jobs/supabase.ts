/**
 * Supabase implementation of JobRepository. RLS is intended to restrict every query to
 * auth.uid() (migration 0010_jobs.sql); the userId argument is only checked against the
 * session user, and every query also filters on it. UNVERIFIED against a live project (no credentials): covered by
 * mocked-client tests only.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { JobRequirement, RequirementImportance, TargetJob } from "@/lib/contracts";
import type { JobRepository } from "./types";

const TABLE = "target_jobs";
const REQUIREMENTS_TABLE = "job_requirements";
const COLUMNS =
  "id, title, company, url, description, created_at, " +
  "job_requirements(id, name, importance, source_quote, created_at)";

interface JobRow {
  id: string;
  title: string;
  company: string | null;
  url: string | null;
  description: string | null;
  created_at: string;
  job_requirements?: RequirementRow[] | null;
}

interface RequirementRow {
  id: string;
  name: string;
  importance: RequirementImportance;
  source_quote: string | null;
  created_at: string;
}

function toRequirement(row: RequirementRow): JobRequirement {
  const requirement: JobRequirement = { id: row.id, name: row.name, importance: row.importance };
  if (row.source_quote) requirement.sourceQuote = row.source_quote;
  return requirement;
}

function toJob(row: JobRow): TargetJob {
  const job: TargetJob = {
    id: row.id,
    title: row.title,
    requirements: [...(row.job_requirements ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
      .map(toRequirement),
    createdAt: row.created_at,
  };
  if (row.company) job.company = row.company;
  if (row.url) job.url = row.url;
  if (row.description) job.description = row.description;
  return job;
}

function toColumns(job: TargetJob) {
  return {
    title: job.title,
    company: job.company ?? null,
    url: job.url ?? null,
    description: job.description ?? null,
  };
}

export class SupabaseJobRepository implements JobRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly sessionUserId: string,
  ) {}

  private assertSessionUser(userId: string) {
    if (userId !== this.sessionUserId) throw new Error("Repository used for a different user.");
  }

  /** Only the Postgres error code is surfaced: messages can contain user data. */
  private fail(action: string, error: { code?: string } | null): never {
    throw new Error(`Could not ${action} jobs (code ${error?.code ?? "unknown"})`);
  }

  async list(userId: string): Promise<TargetJob[]> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(TABLE)
      .select(COLUMNS)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) this.fail("load", error);
    return ((data ?? []) as unknown as JobRow[]).map(toJob);
  }

  async count(userId: string): Promise<number> {
    this.assertSessionUser(userId);
    const { count, error } = await this.client
      .from(TABLE)
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) this.fail("load", error);
    return count ?? 0;
  }

  async get(userId: string, id: string): Promise<TargetJob | null> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(TABLE)
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();
    if (error) this.fail("load", error);
    return data ? toJob(data as unknown as JobRow) : null;
  }

  async create(userId: string, job: TargetJob): Promise<void> {
    this.assertSessionUser(userId);
    const { error } = await this.client.from(TABLE).insert({
      id: job.id,
      user_id: userId,
      ...toColumns(job),
      created_at: job.createdAt,
    });
    if (error) this.fail("save", error);
  }

  async update(userId: string, job: TargetJob): Promise<boolean> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(TABLE)
      .update({ ...toColumns(job), updated_at: new Date().toISOString() })
      .eq("id", job.id)
      .eq("user_id", userId)
      .select("id");
    if (error) this.fail("save", error);
    return (data ?? []).length > 0;
  }

  async delete(userId: string, id: string): Promise<boolean> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(TABLE)
      .delete()
      .eq("id", id)
      .eq("user_id", userId)
      .select("id");
    if (error) this.fail("delete", error);
    return (data ?? []).length > 0;
  }

  async addRequirements(
    userId: string,
    jobId: string,
    requirements: JobRequirement[],
  ): Promise<boolean> {
    this.assertSessionUser(userId);
    // The composite foreign key (target_job_id, user_id) enforces the same ownership in the database.
    const { data: owned, error: ownedError } = await this.client
      .from(TABLE)
      .select("id")
      .eq("id", jobId)
      .eq("user_id", userId)
      .maybeSingle();
    if (ownedError) this.fail("load", ownedError);
    if (!owned) return false;
    const { error } = await this.client.from(REQUIREMENTS_TABLE).insert(
      requirements.map((r) => ({
        id: r.id,
        user_id: userId,
        target_job_id: jobId,
        name: r.name,
        importance: r.importance,
        source_quote: r.sourceQuote ?? null,
      })),
    );
    // 23503: the job was deleted between the ownership check and the insert, so it is gone.
    if (error?.code === "23503") return false;
    if (error) this.fail("save", error);
    return true;
  }

  async removeRequirement(userId: string, jobId: string, requirementId: string): Promise<boolean> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(REQUIREMENTS_TABLE)
      .delete()
      .eq("id", requirementId)
      .eq("target_job_id", jobId)
      .eq("user_id", userId)
      .select("id");
    if (error) this.fail("delete", error);
    return (data ?? []).length > 0;
  }
}
