// @vitest-environment node
// Mocked-client tests only. They prove the query shapes and row mapping, NOT behavior
// against a real Supabase project (see docs/production-setup.md): RLS and the SQL
// constraints have never run against a real database.
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TargetJob } from "@/lib/contracts";
import { SupabaseJobRepository } from "./supabase";

const ALICE = "aaaaaaaa-0000-4000-8000-000000000001";
const ID = "11111111-1111-4111-8111-111111111111";
const NOW = "2026-12-13T10:00:00.000Z";

type Call = [string, ...unknown[]];

/**
 * Chainable fake of the PostgREST builder. Each `from()` starts a new query and its calls
 * are recorded separately, so a test can tell which query a filter was attached to.
 */
function fakeClient(result: {
  data?: unknown;
  count?: number | null;
  error?: { code?: string; message?: string } | null;
}) {
  const queries: Call[][] = [];
  const client = {
    from: (table: string) => {
      const calls: Call[] = [["from", table]];
      queries.push(calls);
      const builder: unknown = new Proxy(
        {},
        {
          get(_t, prop: string) {
            if (prop === "then") {
              return (resolve: (v: unknown) => unknown) =>
                resolve({ data: null, error: null, count: null, ...result });
            }
            return (...args: unknown[]) => {
              calls.push([prop, ...args]);
              return builder;
            };
          },
        },
      );
      return builder;
    },
  } as unknown as SupabaseClient;
  return { client, queries };
}

const filters = (query: Call[]) => query.filter((c) => c[0] === "eq").map((c) => [c[1], c[2]]);

const job: TargetJob = {
  id: ID,
  title: "Frontend Engineer",
  company: "Example Corp",
  requirements: [],
  createdAt: NOW,
};

describe("SupabaseJobRepository (mocked client)", () => {
  it("lists the user's rows newest first and maps columns to a TargetJob", async () => {
    const { client, queries } = fakeClient({
      data: [
        {
          id: ID,
          title: "T",
          company: null,
          url: "https://example.com",
          description: null,
          created_at: NOW,
        },
      ],
    });
    const jobs = await new SupabaseJobRepository(client, ALICE).list(ALICE);
    expect(jobs).toEqual([
      {
        id: ID,
        title: "T",
        url: "https://example.com",
        requirements: [],
        createdAt: NOW,
      },
    ]);
    expect(queries).toHaveLength(1);
    expect(queries[0]).toContainEqual(["from", "target_jobs"]);
    expect(filters(queries[0])).toEqual([["user_id", ALICE]]);
    expect(queries[0]).toContainEqual(["order", "created_at", { ascending: false }]);
  });

  it("gets one job filtered by both the user and the id, and returns null when absent", async () => {
    const hit = fakeClient({
      data: {
        id: ID,
        title: "T",
        company: null,
        url: null,
        description: null,
        created_at: NOW,
      },
    });
    expect(await new SupabaseJobRepository(hit.client, ALICE).get(ALICE, ID)).toMatchObject({
      id: ID,
    });
    expect(filters(hit.queries[0])).toEqual([
      ["user_id", ALICE],
      ["id", ID],
    ]);

    const miss = fakeClient({ data: null });
    expect(await new SupabaseJobRepository(miss.client, ALICE).get(ALICE, ID)).toBeNull();
  });

  it("counts only the user's rows without downloading them", async () => {
    const { client, queries } = fakeClient({ count: 7 });
    expect(await new SupabaseJobRepository(client, ALICE).count(ALICE)).toBe(7);
    expect(queries[0]).toContainEqual(["select", "id", { count: "exact", head: true }]);
    expect(filters(queries[0])).toEqual([["user_id", ALICE]]);
  });

  it("inserts a row with the session user and null for absent optional fields", async () => {
    const { client, queries } = fakeClient({});
    await new SupabaseJobRepository(client, ALICE).create(ALICE, job);
    expect(queries[0]).toContainEqual([
      "insert",
      {
        id: ID,
        user_id: ALICE,
        title: "Frontend Engineer",
        company: "Example Corp",
        url: null,
        description: null,
        created_at: NOW,
      },
    ]);
  });

  it("updates only the editable columns, filtered by id and user, and reports a match", async () => {
    const hit = fakeClient({ data: [{ id: ID }] });
    expect(await new SupabaseJobRepository(hit.client, ALICE).update(ALICE, job)).toBe(true);
    const update = hit.queries[0].find((c) => c[0] === "update");
    expect(Object.keys(update![1] as object).sort()).toEqual([
      "company",
      "description",
      "title",
      "updated_at",
      "url",
    ]); // never user_id, id, or created_at
    expect(filters(hit.queries[0])).toEqual([
      ["id", ID],
      ["user_id", ALICE],
    ]);

    const miss = fakeClient({ data: [] });
    expect(await new SupabaseJobRepository(miss.client, ALICE).update(ALICE, job)).toBe(false);
  });

  it("deletes filtered by id and user, and reports whether a row matched", async () => {
    const hit = fakeClient({ data: [{ id: ID }] });
    expect(await new SupabaseJobRepository(hit.client, ALICE).delete(ALICE, ID)).toBe(true);
    expect(hit.queries[0].map((c) => c[0])).toContain("delete");
    expect(filters(hit.queries[0])).toEqual([
      ["id", ID],
      ["user_id", ALICE],
    ]);
    const miss = fakeClient({ data: [] });
    expect(await new SupabaseJobRepository(miss.client, ALICE).delete(ALICE, ID)).toBe(false);
  });

  it("refuses to be used for a different user than the session user, for every method", async () => {
    const { client, queries } = fakeClient({});
    const repo = new SupabaseJobRepository(client, ALICE);
    const other = "someone-else";
    for (const call of [
      () => repo.list(other),
      () => repo.count(other),
      () => repo.get(other, ID),
      () => repo.create(other, job),
      () => repo.update(other, job),
      () => repo.delete(other, ID),
    ]) {
      await expect(call()).rejects.toThrow(/different user/);
    }
    expect(queries).toHaveLength(0); // no query was sent
  });

  it("throws errors that carry only the Postgres code, never the message", async () => {
    const { client } = fakeClient({
      error: { code: "42501", message: "secret row detail" },
    });
    const err = await new SupabaseJobRepository(client, ALICE).list(ALICE).catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain("42501");
    expect((err as Error).message).not.toContain("secret row detail");
  });
});

describe("SupabaseJobRepository requirements (mocked client, issue #11)", () => {
  const REQ = "44444444-4444-4444-8444-444444444444";
  const requirement = {
    id: REQ,
    name: "React",
    importance: "required" as const,
    sourceQuote: "Required: React.",
  };

  it("reads requirements with the job, oldest first, and maps source_quote", async () => {
    const { client, queries } = fakeClient({
      data: {
        id: ID,
        title: "T",
        company: null,
        url: null,
        description: null,
        created_at: NOW,
        job_requirements: [
          {
            id: "b",
            name: "Go",
            importance: "preferred",
            source_quote: null,
            created_at: "2026-12-13T10:00:02.000Z",
          },
          {
            id: REQ,
            name: "React",
            importance: "required",
            source_quote: "Required: React.",
            created_at: "2026-12-13T10:00:01.000Z",
          },
        ],
      },
    });
    const got = await new SupabaseJobRepository(client, ALICE).get(ALICE, ID);
    expect(got?.requirements).toEqual([
      requirement,
      { id: "b", name: "Go", importance: "preferred" },
    ]);
    const select = queries[0].find((c) => c[0] === "select");
    expect(String(select![1])).toContain("job_requirements(");
    expect(filters(queries[0])).toEqual([
      ["user_id", ALICE],
      ["id", ID],
    ]);
  });

  it("checks the job belongs to the user before inserting, then inserts with the session user", async () => {
    const { client, queries } = fakeClient({ data: { id: ID } });
    expect(
      await new SupabaseJobRepository(client, ALICE).addRequirements(ALICE, ID, [requirement]),
    ).toBe(true);
    expect(queries).toHaveLength(2);
    expect(queries[0]).toContainEqual(["from", "target_jobs"]);
    expect(filters(queries[0])).toEqual([
      ["id", ID],
      ["user_id", ALICE],
    ]);
    expect(queries[1]).toContainEqual(["from", "job_requirements"]);
    expect(queries[1]).toContainEqual([
      "insert",
      [
        {
          id: REQ,
          user_id: ALICE,
          target_job_id: ID,
          name: "React",
          importance: "required",
          source_quote: "Required: React.",
        },
      ],
    ]);
  });

  it("returns false and inserts nothing when the user has no such job", async () => {
    const { client, queries } = fakeClient({ data: null });
    expect(
      await new SupabaseJobRepository(client, ALICE).addRequirements(ALICE, ID, [requirement]),
    ).toBe(false);
    expect(queries).toHaveLength(1);
  });

  it("removes one requirement filtered by id, job, and user, and reports whether a row matched", async () => {
    const hit = fakeClient({ data: [{ id: REQ }] });
    expect(
      await new SupabaseJobRepository(hit.client, ALICE).removeRequirement(ALICE, ID, REQ),
    ).toBe(true);
    expect(hit.queries[0]).toContainEqual(["from", "job_requirements"]);
    expect(hit.queries[0].map((c) => c[0])).toContain("delete");
    expect(filters(hit.queries[0])).toEqual([
      ["id", REQ],
      ["target_job_id", ID],
      ["user_id", ALICE],
    ]);
    const miss = fakeClient({ data: [] });
    expect(
      await new SupabaseJobRepository(miss.client, ALICE).removeRequirement(ALICE, ID, REQ),
    ).toBe(false);
  });

  it("refuses a different user and leaks only the Postgres code on errors", async () => {
    const { client, queries } = fakeClient({ error: { code: "23514", message: "row detail" } });
    const repo = new SupabaseJobRepository(client, ALICE);
    await expect(repo.addRequirements("other", ID, [requirement])).rejects.toThrow(
      /different user/,
    );
    await expect(repo.removeRequirement("other", ID, REQ)).rejects.toThrow(/different user/);
    expect(queries).toHaveLength(0);
    const err = await repo.removeRequirement(ALICE, ID, REQ).catch((e: Error) => e);
    expect((err as Error).message).toContain("23514");
    expect((err as Error).message).not.toContain("row detail");
  });

  it("treats a foreign-key failure on insert (job deleted meanwhile) as not found", async () => {
    const answers: Record<string, unknown> = {
      target_jobs: { data: { id: ID }, error: null },
      job_requirements: { data: null, error: { code: "23503", message: "row detail" } },
    };
    const client = {
      from: (table: string) =>
        new Proxy(
          {},
          {
            get: (_t, prop: string) =>
              prop === "then"
                ? (resolve: (v: unknown) => unknown) => resolve(answers[table])
                : () => client.from(table),
          },
        ),
    } as unknown as SupabaseClient;
    expect(
      await new SupabaseJobRepository(client, ALICE).addRequirements(ALICE, ID, [requirement]),
    ).toBe(false);
  });
});
