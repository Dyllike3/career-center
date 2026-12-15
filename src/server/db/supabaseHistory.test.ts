// @vitest-environment node
/**
 * SupabaseRecordRepository with a mocked query builder: proves user scoping,
 * column mapping and fail-closed errors. It does NOT prove RLS (run
 * supabase/tests/rls_isolation.sql against a real project, #5).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { EXPERIENCE_MAPPING, PROJECT_MAPPING, SupabaseRecordRepository } from "./supabaseHistory";

const USER = "aaaaaaaa-0000-4000-8000-000000000001";
const ID = "eeeeeeee-0000-4000-8000-000000000005";

type Call = [string, ...unknown[]];

function fakeClient(result: { data: unknown; error: unknown }) {
  const calls: Call[] = [];
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "order", "insert", "update", "delete"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  builder.maybeSingle = async () => {
    calls.push(["maybeSingle"]);
    return result;
  };
  builder.then = (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve);
  const client = {
    from: (table: string) => {
      calls.push(["from", table]);
      return builder;
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}

describe("SupabaseRecordRepository", () => {
  it("list() scopes to the user and maps experience rows (nulls dropped)", async () => {
    const { client, calls } = fakeClient({
      data: [
        {
          id: ID,
          title: "Intern",
          organization: "Example Corp",
          start_date: "2025-06-01",
          end_date: null,
          description: null,
        },
      ],
      error: null,
    });
    const rows = await new SupabaseRecordRepository(client, USER, EXPERIENCE_MAPPING).list(USER);
    expect(calls).toContainEqual(["from", "experiences"]);
    expect(calls).toContainEqual(["eq", "user_id", USER]);
    expect(rows).toEqual([
      { id: ID, title: "Intern", organization: "Example Corp", startDate: "2025-06-01" },
    ]);
  });

  it("insert() writes snake_case columns and never a user id", async () => {
    const { client, calls } = fakeClient({ data: null, error: null });
    await new SupabaseRecordRepository(client, USER, PROJECT_MAPPING).insert(USER, {
      id: ID,
      name: "Career Center",
      skillNames: ["TypeScript"],
    });
    const insert = calls.find((c) => c[0] === "insert")!;
    expect(insert[1]).toEqual({
      id: ID,
      name: "Career Center",
      description: null,
      url: null,
      skill_names: ["TypeScript"],
    });
  });

  it("update()/remove() are scoped to the user and report whether a row matched", async () => {
    const hit = fakeClient({ data: { id: ID }, error: null });
    const repo = new SupabaseRecordRepository(hit.client, USER, PROJECT_MAPPING);
    expect(await repo.update(USER, { id: ID, name: "X", skillNames: [] })).toBe(true);
    expect(hit.calls).toContainEqual(["eq", "user_id", USER]);
    expect(hit.calls).toContainEqual(["eq", "id", ID]);
    const miss = fakeClient({ data: null, error: null });
    expect(
      await new SupabaseRecordRepository(miss.client, USER, PROJECT_MAPPING).remove(USER, ID),
    ).toBe(false);
  });

  it("malformed ids return false without querying", async () => {
    const { client, calls } = fakeClient({ data: { id: ID }, error: null });
    const repo = new SupabaseRecordRepository(client, USER, EXPERIENCE_MAPPING);
    expect(await repo.remove(USER, "not-a-uuid")).toBe(false);
    expect(await repo.update(USER, { id: "nope", title: "A", organization: "B" })).toBe(false);
    expect(calls).toEqual([]);
  });

  it("refuses another user and reports only the error code", async () => {
    const { client } = fakeClient({
      data: null,
      error: { code: "42501", message: "secret Alice detail" },
    });
    const repo = new SupabaseRecordRepository(client, USER, EXPERIENCE_MAPPING);
    await expect(repo.list("someone-else")).rejects.toThrow(/different user/);
    const error = await repo.list(USER).catch((e: Error) => e);
    expect(String(error)).toMatch(/code 42501/);
    expect(String(error)).not.toMatch(/Alice/);
  });
});
