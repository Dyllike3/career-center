// @vitest-environment node
/**
 * SupabaseInterviewRepository with a mocked query builder. Proves our code
 * builds the expected queries (user scoping, pending-only decide) and fails
 * closed; it does NOT prove Supabase or RLS behavior
 * (supabase/tests/rls_isolation_interview.sql, run as part of #5).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { SupabaseInterviewRepository } from "./supabaseInterview";
import { PendingAnswerExistsError } from "./types";

const USER = "aaaaaaaa-0000-4000-8000-000000000001";
const ANSWER = "eeeeeeee-0000-4000-8000-000000000005";

type Call = [string, ...unknown[]];

/** A chainable fake that records every call and resolves to `result`. */
function fakeClient(result: { data: unknown; error: unknown }) {
  const calls: Call[] = [];
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order", "insert", "update"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  for (const method of ["single", "maybeSingle"]) {
    builder[method] = async () => {
      calls.push([method]);
      return result;
    };
  }
  builder.then = (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
  const client = {
    from: (table: string) => {
      calls.push(["from", table]);
      return builder;
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}

const row = {
  id: ANSWER,
  question_id: "skill:cccccccc-0000-4000-8000-000000000003",
  skill_id: "cccccccc-0000-4000-8000-000000000003",
  skill_name: "Docker",
  question: "Have you used Docker? If so, tell us where and what you did with it.",
  choice: "used",
  answer: "Ran CI in Docker",
  proposed_status: "self-reported",
  proposed_evidence: "Ran CI in Docker",
  decision: "pending",
  created_at: "2026-12-13T10:00:00.000Z",
  decided_at: null,
};

describe("SupabaseInterviewRepository", () => {
  it("listPending() scopes to the user and pending answers, and maps rows", async () => {
    const { client, calls } = fakeClient({ data: [row], error: null });
    const answers = await new SupabaseInterviewRepository(client, USER).listPending(USER);
    expect(calls).toContainEqual(["from", "interview_answers"]);
    expect(calls).toContainEqual(["eq", "user_id", USER]);
    expect(calls).toContainEqual(["eq", "decision", "pending"]);
    expect(answers).toEqual([
      {
        id: ANSWER,
        questionId: row.question_id,
        skillId: row.skill_id,
        skillName: "Docker",
        question: row.question,
        choice: "used",
        answer: "Ran CI in Docker",
        proposedStatus: "self-reported",
        proposedEvidence: "Ran CI in Docker",
        decision: "pending",
        createdAt: row.created_at,
      },
    ]);
  });

  it("insert() never sends a user id (the column defaults to auth.uid())", async () => {
    const { client, calls } = fakeClient({ data: row, error: null });
    await new SupabaseInterviewRepository(client, USER).insert(USER, {
      questionId: row.question_id,
      skillId: row.skill_id,
      skillName: "Docker",
      question: row.question,
      choice: "used",
      answer: "Ran CI in Docker",
      proposedStatus: "self-reported",
      proposedEvidence: "Ran CI in Docker",
      decision: "pending",
    });
    const insert = calls.find((c) => c[0] === "insert")!;
    expect(insert[1]).not.toHaveProperty("user_id");
    expect(insert[1]).toMatchObject({
      choice: "used",
      decision: "pending",
      proposed_status: "self-reported",
    });
  });

  it("decide() only updates a pending answer of this user", async () => {
    const { client, calls } = fakeClient({
      data: { ...row, decision: "accepted", decided_at: "2026-12-13T11:00:00.000Z" },
      error: null,
    });
    const decided = await new SupabaseInterviewRepository(client, USER).decide(
      USER,
      ANSWER,
      "accepted",
    );
    expect(calls).toContainEqual(["eq", "user_id", USER]);
    expect(calls).toContainEqual(["eq", "id", ANSWER]);
    expect(calls).toContainEqual(["eq", "decision", "pending"]);
    expect(decided).toMatchObject({ decision: "accepted", decidedAt: "2026-12-13T11:00:00.000Z" });
  });

  it("decide() returns null when nothing matched (already decided or another user's id)", async () => {
    const { client } = fakeClient({ data: null, error: null });
    expect(
      await new SupabaseInterviewRepository(client, USER).decide(USER, ANSWER, "rejected"),
    ).toBeNull();
  });

  it("reopen() only resets an accepted answer of this user back to pending", async () => {
    const { client, calls } = fakeClient({ data: row, error: null });
    expect(await new SupabaseInterviewRepository(client, USER).reopen(USER, ANSWER)).toBe(true);
    expect(calls).toContainEqual(["update", { decision: "pending", decided_at: null }]);
    expect(calls).toContainEqual(["eq", "user_id", USER]);
    expect(calls).toContainEqual(["eq", "decision", "accepted"]);
  });

  it("insert() maps the one-pending-answer-per-skill unique violation to PendingAnswerExistsError", async () => {
    const { client } = fakeClient({ data: null, error: { code: "23505", message: "duplicate" } });
    const error = await new SupabaseInterviewRepository(client, USER)
      .insert(USER, {
        questionId: row.question_id,
        skillId: row.skill_id,
        skillName: "Docker",
        question: row.question,
        choice: "none",
        answer: "",
        proposedStatus: "confirmed-gap",
        decision: "pending",
      })
      .catch((e: Error) => e);
    expect(error).toBeInstanceOf(PendingAnswerExistsError);
  });

  it("get()/decide() return null for a malformed id without querying", async () => {
    const { client, calls } = fakeClient({ data: row, error: null });
    const repo = new SupabaseInterviewRepository(client, USER);
    expect(await repo.get(USER, "not-a-uuid")).toBeNull();
    expect(await repo.decide(USER, "not-a-uuid", "accepted")).toBeNull();
    expect(calls).toEqual([]);
  });

  it("refuses to act for a different user than the session user", async () => {
    const { client } = fakeClient({ data: [], error: null });
    await expect(
      new SupabaseInterviewRepository(client, USER).listPending("someone-else"),
    ).rejects.toThrow(/different user/);
  });

  it("errors carry only the Postgres code, never the message", async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: "42501", message: "secret detail Alice" },
    });
    const error = await new SupabaseInterviewRepository(client, USER)
      .listPending(USER)
      .catch((e: Error) => e);
    expect(String(error)).toMatch(/code 42501/);
    expect(String(error)).not.toMatch(/Alice/);
  });
});
