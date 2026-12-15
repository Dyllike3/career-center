/**
 * Supabase implementations of RecordRepository for `experiences` and
 * `projects` (tables and RLS from 0001_profile). RLS restricts every query to
 * auth.uid(); the userId argument is only checked against the session user.
 * UNVERIFIED against a live project (no credentials; #5).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Experience, Project } from "@/lib/contracts";
import { isUuid } from "@/lib/profileInput";
import type { RecordRepository } from "./types";

interface TableMapping<T, Row> {
  table: "experiences" | "projects";
  columns: string;
  fromRow(row: Row): T;
  /** Columns to write (never user_id: it defaults to auth.uid()). */
  toRow(record: T): Record<string, unknown>;
}

interface ExperienceRow {
  id: string;
  title: string;
  organization: string;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
}

interface ProjectRow {
  id: string;
  name: string;
  description: string | null;
  url: string | null;
  skill_names: string[] | null;
}

export const EXPERIENCE_MAPPING: TableMapping<Experience, ExperienceRow> = {
  table: "experiences",
  columns: "id, title, organization, start_date, end_date, description",
  fromRow: (r) => ({
    id: r.id,
    title: r.title,
    organization: r.organization,
    ...(r.start_date ? { startDate: r.start_date } : {}),
    ...(r.end_date ? { endDate: r.end_date } : {}),
    ...(r.description ? { description: r.description } : {}),
  }),
  toRow: (e) => ({
    id: e.id,
    title: e.title,
    organization: e.organization,
    start_date: e.startDate ?? null,
    end_date: e.endDate ?? null,
    description: e.description ?? null,
  }),
};

export const PROJECT_MAPPING: TableMapping<Project, ProjectRow> = {
  table: "projects",
  columns: "id, name, description, url, skill_names",
  fromRow: (r) => ({
    id: r.id,
    name: r.name,
    ...(r.description ? { description: r.description } : {}),
    ...(r.url ? { url: r.url } : {}),
    skillNames: r.skill_names ?? [],
  }),
  toRow: (p) => ({
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    url: p.url ?? null,
    skill_names: p.skillNames,
  }),
};

export class SupabaseRecordRepository<
  T extends { id: string },
  Row,
> implements RecordRepository<T> {
  constructor(
    private readonly client: SupabaseClient,
    private readonly sessionUserId: string,
    private readonly mapping: TableMapping<T, Row>,
  ) {}

  private assertSessionUser(userId: string) {
    if (userId !== this.sessionUserId) throw new Error("Repository used for a different user.");
  }

  // Only the Postgres error code: messages can contain user data.
  private failed(what: string, error: { code?: string }): Error {
    return new Error(`Could not ${what} ${this.mapping.table} (code ${error.code ?? "unknown"})`);
  }

  async list(userId: string): Promise<T[]> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from(this.mapping.table)
      .select(this.mapping.columns)
      .eq("user_id", userId)
      .order("created_at", { ascending: true });
    if (error) throw this.failed("load", error);
    return ((data ?? []) as Row[]).map(this.mapping.fromRow);
  }

  async insert(userId: string, record: T): Promise<void> {
    this.assertSessionUser(userId);
    const { error } = await this.client.from(this.mapping.table).insert(this.mapping.toRow(record));
    if (error) throw this.failed("save", error);
  }

  async update(userId: string, record: T): Promise<boolean> {
    this.assertSessionUser(userId);
    if (!isUuid(record.id)) return false;
    const { id, ...columns } = this.mapping.toRow(record);
    const { data, error } = await this.client
      .from(this.mapping.table)
      .update({ ...columns, updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("id", id as string)
      .select("id")
      .maybeSingle();
    if (error) throw this.failed("update", error);
    return data !== null;
  }

  async remove(userId: string, id: string): Promise<boolean> {
    this.assertSessionUser(userId);
    if (!isUuid(id)) return false;
    const { data, error } = await this.client
      .from(this.mapping.table)
      .delete()
      .eq("user_id", userId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) throw this.failed("delete", error);
    return data !== null;
  }
}
