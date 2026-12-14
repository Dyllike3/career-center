/**
 * Supabase implementation of InterviewRepository (table `interview_answers`,
 * migration 0002_interview). RLS restricts every query to auth.uid(); the
 * userId argument is only checked against the session user.
 * UNVERIFIED against a live project (no credentials; applying the migration is #5).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { InterviewAnswer } from "@/lib/contracts";
import { isUuid } from "@/lib/profileInput";
import { PendingAnswerExistsError, type InterviewRepository } from "./types";

const COLUMNS =
  "id, question_id, skill_id, skill_name, question, choice, answer, proposed_status, proposed_evidence, decision, created_at, decided_at";

interface AnswerRow {
  id: string;
  question_id: string;
  skill_id: string;
  skill_name: string;
  question: string;
  choice: InterviewAnswer["choice"];
  answer: string;
  proposed_status: InterviewAnswer["proposedStatus"] | null;
  proposed_evidence: string | null;
  decision: InterviewAnswer["decision"];
  created_at: string;
  decided_at: string | null;
}

function fromRow(row: AnswerRow): InterviewAnswer {
  return {
    id: row.id,
    questionId: row.question_id,
    skillId: row.skill_id,
    skillName: row.skill_name,
    question: row.question,
    choice: row.choice,
    answer: row.answer,
    ...(row.proposed_status ? { proposedStatus: row.proposed_status } : {}),
    ...(row.proposed_evidence ? { proposedEvidence: row.proposed_evidence } : {}),
    decision: row.decision,
    createdAt: row.created_at,
    ...(row.decided_at ? { decidedAt: row.decided_at } : {}),
  };
}

// Only the Postgres error code: messages can contain user data.
function failed(what: string, error: { code?: string }): Error {
  return new Error(`Could not ${what} interview answers (code ${error.code ?? "unknown"})`);
}

export class SupabaseInterviewRepository implements InterviewRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly sessionUserId: string,
  ) {}

  private assertSessionUser(userId: string) {
    if (userId !== this.sessionUserId) throw new Error("Repository used for a different user.");
  }

  async listPending(userId: string): Promise<InterviewAnswer[]> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from("interview_answers")
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("decision", "pending")
      .order("created_at", { ascending: true });
    if (error) throw failed("load", error);
    return ((data ?? []) as AnswerRow[]).map(fromRow);
  }

  async get(userId: string, id: string): Promise<InterviewAnswer | null> {
    this.assertSessionUser(userId);
    if (!isUuid(id)) return null; // avoid a Postgres cast error for a malformed id
    const { data, error } = await this.client
      .from("interview_answers")
      .select(COLUMNS)
      .eq("user_id", userId)
      .eq("id", id)
      .maybeSingle();
    if (error) throw failed("load", error);
    return data ? fromRow(data as AnswerRow) : null;
  }

  async insert(
    userId: string,
    answer: Omit<InterviewAnswer, "id" | "createdAt">,
  ): Promise<InterviewAnswer> {
    this.assertSessionUser(userId);
    const { data, error } = await this.client
      .from("interview_answers")
      .insert({
        // user_id defaults to auth.uid(); RLS checks it.
        question_id: answer.questionId,
        skill_id: answer.skillId,
        skill_name: answer.skillName,
        question: answer.question,
        choice: answer.choice,
        answer: answer.answer,
        proposed_status: answer.proposedStatus ?? null,
        proposed_evidence: answer.proposedEvidence ?? null,
        decision: answer.decision,
      })
      .select(COLUMNS)
      .single();
    // 23505: the partial unique index allows one pending answer per skill.
    if (error?.code === "23505") throw new PendingAnswerExistsError();
    if (error) throw failed("save", error);
    return fromRow(data as AnswerRow);
  }

  async decide(
    userId: string,
    id: string,
    decision: "accepted" | "rejected",
  ): Promise<InterviewAnswer | null> {
    this.assertSessionUser(userId);
    if (!isUuid(id)) return null;
    // Conditional update: only a still-pending answer changes, so a decision is final.
    const { data, error } = await this.client
      .from("interview_answers")
      .update({ decision, decided_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("id", id)
      .eq("decision", "pending")
      .select(COLUMNS)
      .maybeSingle();
    if (error) throw failed("update", error);
    return data ? fromRow(data as AnswerRow) : null;
  }

  async reopen(userId: string, id: string): Promise<boolean> {
    this.assertSessionUser(userId);
    if (!isUuid(id)) return false;
    const { data, error } = await this.client
      .from("interview_answers")
      .update({ decision: "pending", decided_at: null })
      .eq("user_id", userId)
      .eq("id", id)
      .eq("decision", "accepted")
      .select("id")
      .maybeSingle();
    if (error) throw failed("update", error);
    return data !== null;
  }
}
